import os
import time
import json
import sqlite3
import traceback
import uuid
import librosa
from faster_whisper import WhisperModel
import torch

class DatabaseManager:
    def __init__(self, db_path):
        self.db_path = db_path

    def get_connection(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def fetch_next_job(self):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM videos WHERE status = 'WAITING' ORDER BY upload_date ASC LIMIT 1"
        )
        row = cursor.fetchone()
        conn.close()
        return row

    def update_video_status(self, video_id, status, duration=0, processing_time=0, retry_count=0):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE videos 
            SET status = ?, duration = ?, processing_time = ?, retry_count = ?
            WHERE id = ?
            """,
            (status, duration, processing_time, retry_count, video_id)
        )
        conn.commit()
        conn.close()

    def get_video_status(self, video_id):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT status FROM videos WHERE id = ?", (video_id,))
        row = cursor.fetchone()
        conn.close()
        return row["status"] if row else None

    def update_video_progress(self, video_id, progress, current_chunk=0):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute("UPDATE videos SET progress = ?, current_chunk = ? WHERE id = ?", (progress, current_chunk, video_id))
        conn.commit()
        conn.close()

    def save_transcript(self, video_id, raw_text, segments, file_path):
        conn = self.get_connection()
        cursor = conn.cursor()
        transcript_id = str(uuid.uuid4())
        segments_json = json.dumps(segments, ensure_ascii=False)
        cursor.execute(
            """
            INSERT OR REPLACE INTO transcripts (id, video_id, language, raw_transcript, segments, file_path)
            VALUES (?, ?, 'vi', ?, ?, ?)
            """,
            (transcript_id, video_id, raw_text, segments_json, file_path)
        )
        conn.commit()
        conn.close()

    def log_history(self, video_id, action):
        conn = self.get_connection()
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO histories (id, video_id, action) VALUES (?, ?, ?)",
            (str(uuid.uuid4()), video_id, action)
        )
        conn.commit()
        conn.close()


class TranscriptionService:
    def __init__(self):
        self.models = {}
        # Detect device
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.compute_type = "float16" if self.device == "cuda" else "int8"
        print(f"TranscriptionService initialized. Default device: {self.device}, compute_type: {self.compute_type}")

    def get_model(self, model_size):
        # map frontend models to faster-whisper equivalents
        model_map = {
            "tiny": "tiny",
            "base": "base",
            "small": "small",
            "medium": "medium",
            "large-v3": "large-v3"
        }
        whisper_model_name = model_map.get(model_size, "small")

        if whisper_model_name not in self.models:
            print(f"Loading Whisper model '{whisper_model_name}' on {self.device} ({self.compute_type})...")
            try:
                self.models[whisper_model_name] = WhisperModel(
                    whisper_model_name, 
                    device=self.device, 
                    compute_type=self.compute_type
                )
            except Exception as e:
                print(f"Failed to load model on {self.device} due to: {e}. Falling back to CPU with int8.")
                self.models[whisper_model_name] = WhisperModel(
                    whisper_model_name,
                    device="cpu",
                    compute_type="int8"
                )
            print(f"Model '{whisper_model_name}' loaded successfully!")
        return self.models[whisper_model_name]

    def transcribe(self, file_path, model_size="small"):
        model = self.get_model(model_size)
        
        # Transcribe with language set to Vietnamese
        segments_gen, info = model.transcribe(file_path, beam_size=5, language="vi")
        
        segments = []
        raw_text_parts = []
        for segment in segments_gen:
            segments.append({
                "start": float(segment.start),
                "end": float(segment.end),
                "text": segment.text
            })
            raw_text_parts.append(segment.text)
            
        raw_text = " ".join(raw_text_parts)
        return raw_text, segments


class WorkerEngine:
    def __init__(self, db_manager, transcriber, shared_dir):
        self.db_manager = db_manager
        self.transcriber = transcriber
        self.shared_dir = shared_dir

    def run(self):
        print("VidScribe Worker Engine started. Listening for tasks...")
        while True:
            try:
                job = self.db_manager.fetch_next_job()
                if job:
                    self.process_job(job)
                else:
                    time.sleep(3)  # Poll every 3 seconds
            except Exception as e:
                print(f"Error in engine loop: {e}")
                time.sleep(5)

    def process_job(self, job):
        video_id = job["id"]
        file_path = job["file_path"]
        filename = job["filename"]
        retry_count = job["retry_count"]

        print(f"Starting processing job: {filename} (ID: {video_id})")
        self.db_manager.update_video_status(video_id, "RUNNING", retry_count=retry_count)
        self.db_manager.log_history(video_id, "AI_STARTED")

        start_time = time.time()
        try:
            # 1. Measure duration of the file
            duration = 0.0
            try:
                duration = float(librosa.get_duration(path=file_path))
            except Exception as dur_err:
                print(f"Failed to get duration: {dur_err}")

            # 2. Retrieve settings
            model_size = "small"
            try:
                model_size = job["model"]
            except Exception:
                pass
            if not model_size:
                model_size = "small"

            split_segments = 1
            try:
                split_segments = job["split_segments"]
            except Exception:
                pass

            # 3. Transcribe with splitting or full
            chunk_length = 600.0  # 10 minutes
            chunks_metadata = []
            if split_segments == 1 and duration > chunk_length:
                import subprocess
                import math
                num_chunks = int(math.ceil(duration / chunk_length))
                print(f"Splitting file into {num_chunks} chunks of {chunk_length} seconds each.")

                raw_text_parts = []
                all_segments = []

                for idx in range(num_chunks):
                    # Update active chunk index and progress
                    progress_start = int((idx / num_chunks) * 100)
                    self.db_manager.update_video_progress(video_id, progress_start, current_chunk=idx)

                    # Check for pause state before starting each chunk
                    status = self.db_manager.get_video_status(video_id)
                    if status == "PAUSED":
                        print(f"Job {video_id} paused by user. Stopping transcription.")
                        return

                    start_sec = idx * chunk_length
                    chunk_filename = f"{video_id}_chunk_{idx}.wav"
                    chunk_path = os.path.join(self.shared_dir, "uploads", chunk_filename)

                    # Command to extract chunk audio (16kHz mono WAV)
                    cmd = [
                        "ffmpeg", "-y",
                        "-ss", str(start_sec),
                        "-t", str(chunk_length),
                        "-i", file_path,
                        "-vn",
                        "-acodec", "pcm_s16le",
                        "-ar", "16000",
                        "-ac", "1",
                        chunk_path
                    ]
                    print(f"Extracting chunk {idx}: {cmd}")
                    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, check=True, timeout=300)

                    try:
                        # Transcribe chunk
                        chunk_raw, chunk_segs = self.transcriber.transcribe(chunk_path, model_size=model_size)

                        # Adjust timestamps
                        adjusted_segs = []
                        for seg in chunk_segs:
                            seg_copy = seg.copy()
                            seg_copy["start"] += start_sec
                            seg_copy["end"] += start_sec
                            all_segments.append(seg_copy)
                            adjusted_segs.append(seg_copy)

                        chunks_metadata.append({
                            "index": idx,
                            "start": start_sec,
                            "end": min(start_sec + chunk_length, duration),
                            "raw": chunk_raw,
                            "segments": adjusted_segs
                        })

                        if chunk_raw.strip():
                            raw_text_parts.append(chunk_raw)
                    finally:
                        # Clean up chunk file
                        if os.path.exists(chunk_path):
                            os.remove(chunk_path)

                    # Update progress
                    progress_percent = int(((idx + 1) / num_chunks) * 100)
                    self.db_manager.update_video_progress(video_id, progress_percent, current_chunk=idx)
                    print(f"Progress of job {video_id}: {progress_percent}%")

                raw_text = " ".join(raw_text_parts)
                segments = all_segments
            else:
                # No split or short video: Transcribe in one go
                status = self.db_manager.get_video_status(video_id)
                if status == "PAUSED":
                    print(f"Job {video_id} paused by user. Stopping transcription.")
                    return

                self.db_manager.update_video_progress(video_id, 30) # Start progress indicator

                raw_text, segments = self.transcriber.transcribe(file_path, model_size=model_size)

                # Check pause again
                status = self.db_manager.get_video_status(video_id)
                if status == "PAUSED":
                    print(f"Job {video_id} paused by user. Stopping transcription.")
                    return

                self.db_manager.update_video_progress(video_id, 100)

            # 4. Save transcript file physically
            transcript_filename = f"{video_id}_transcript.json"
            transcript_file_path = os.path.join(self.shared_dir, "uploads", transcript_filename)

            with open(transcript_file_path, "w", encoding="utf-8") as f:
                json.dump({
                    "raw": raw_text,
                    "segments": segments,
                    "chunks": chunks_metadata
                }, f, ensure_ascii=False, indent=2)

            # 5. Save to DB
            self.db_manager.save_transcript(video_id, raw_text, segments, transcript_file_path)

            processing_time = round(time.time() - start_time, 2)
            self.db_manager.update_video_status(
                video_id, "COMPLETED", duration=duration, processing_time=processing_time, retry_count=retry_count
            )
            self.db_manager.log_history(video_id, "AI_COMPLETED")
            print(f"Successfully processed job: {filename} in {processing_time}s")

        except Exception as e:
            # If the status is PAUSED, we don't treat it as a failure or retry, just return
            try:
                status = self.db_manager.get_video_status(video_id)
                if status == "PAUSED":
                    print(f"Job {video_id} paused. Aborting failure handling.")
                    return
            except Exception:
                pass

            processing_time = round(time.time() - start_time, 2)
            error_msg = traceback.format_exc()
            print(f"Error processing {filename}: {error_msg}")

            if retry_count < 3:
                new_retry = retry_count + 1
                print(f"Retrying job {filename} ({new_retry}/3)...")
                self.db_manager.update_video_status(
                    video_id, "WAITING", duration=0, processing_time=processing_time, retry_count=new_retry
                )
            else:
                print(f"Job {filename} failed after 3 retries.")
                self.db_manager.update_video_status(
                    video_id, "FAILED", duration=0, processing_time=processing_time, retry_count=retry_count
                )
                self.db_manager.log_history(video_id, "AI_FAILED")


if __name__ == "__main__":
    db_path = os.getenv("DB_PATH", "/app/shared/vidscribe.db")
    shared_dir = os.path.dirname(db_path)
    
    # Wait for DB to be initialized by Backend
    print(f"Waiting for database at {db_path}...")
    while not os.path.exists(db_path):
        time.sleep(2)
        
    db_manager = DatabaseManager(db_path)
    transcriber = TranscriptionService()
    engine = WorkerEngine(db_manager, transcriber, shared_dir)
    engine.run()
