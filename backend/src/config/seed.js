const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../shared/vidscribe.db');
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../../shared/uploads');

// Ensure directories exist
if (!fs.existsSync(path.dirname(dbPath))) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
}
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

console.log('Using database path:', dbPath);

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
    process.exit(1);
  }
  console.log('Connected to SQLite database.');
});

db.serialize(() => {
  // 1. Create tables if they do not exist
  db.run(`
    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL,
      filesize INTEGER NOT NULL,
      duration REAL DEFAULT 0,
      file_path TEXT NOT NULL,
      status TEXT CHECK(status IN ('PENDING', 'WAITING', 'RUNNING', 'PAUSED', 'COMPLETED', 'FAILED')) DEFAULT 'PENDING',
      retry_count INTEGER DEFAULT 0,
      processing_time REAL DEFAULT 0,
      model TEXT DEFAULT 'small',
      progress INTEGER DEFAULT 0,
      split_segments INTEGER DEFAULT 1,
      current_chunk INTEGER DEFAULT 0,
      upload_date TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS transcripts (
      id TEXT PRIMARY KEY,
      video_id TEXT UNIQUE NOT NULL,
      language TEXT DEFAULT 'vi',
      raw_transcript TEXT NOT NULL,
      segments TEXT NOT NULL,
      file_path TEXT NOT NULL,
      created_date TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS histories (
      id TEXT PRIMARY KEY,
      video_id TEXT NOT NULL,
      action TEXT NOT NULL,
      timestamp TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )
  `);

  // 2. Insert mock data
  const videoId = 'mock-video-local-test';
  const transcriptId = uuidv4();
  
  const mockFilename = 'Video_Huong_Dan_Local.mp4';
  const mockFilePath = path.join(uploadDir, mockFilename);
  
  // Create an empty file for the mock video if it doesn't exist
  if (!fs.existsSync(mockFilePath)) {
    fs.writeFileSync(mockFilePath, 'MOCK VIDEO CONTENT', 'utf8');
  }

  const rawTranscript = 'Chào mừng bạn đến với VidScribe. Đây là bản dịch mẫu để bạn chạy thử nghiệm tính năng chỉnh sửa và tải phụ đề trực tiếp trên máy tính cục bộ.';
  const segments = [
    { start: 0.0, end: 4.5, text: 'Chào mừng bạn đến với VidScribe.' },
    { start: 4.5, end: 12.0, text: 'Đây là bản dịch mẫu để bạn chạy thử nghiệm tính năng chỉnh sửa' },
    { start: 12.0, end: 18.5, text: 'và tải phụ đề trực tiếp trên máy tính cục bộ.' }
  ];
  
  const transcriptFilename = `${videoId}_transcript.json`;
  const transcriptFilePath = path.join(uploadDir, transcriptFilename);

  // Write physical transcript json
  const fileJson = {
    raw: rawTranscript,
    segments: segments,
    chunks: [
      {
        index: 0,
        start: 0.0,
        end: 18.5,
        raw: rawTranscript,
        segments: segments
      }
    ]
  };

  fs.writeFileSync(transcriptFilePath, JSON.stringify(fileJson, null, 2), 'utf8');
  console.log('Created physical transcript file at:', transcriptFilePath);

  // Insert or replace video
  db.run(
    `INSERT OR REPLACE INTO videos (id, filename, filesize, duration, file_path, status, processing_time, model, progress, split_segments)
     VALUES (?, ?, ?, ?, ?, 'COMPLETED', 5.4, 'small', 100, 1)`,
    [videoId, mockFilename, 1024 * 1024 * 5, 18.5, mockFilePath],
    (err) => {
      if (err) {
        console.error('Error inserting video:', err.message);
      } else {
        console.log('Inserted mock video.');
      }
    }
  );

  // Insert or replace transcript
  db.run(
    `INSERT OR REPLACE INTO transcripts (id, video_id, language, raw_transcript, segments, file_path)
     VALUES (?, ?, 'vi', ?, ?, ?)`,
    [transcriptId, videoId, rawTranscript, JSON.stringify(segments), transcriptFilePath],
    (err) => {
      if (err) {
        console.error('Error inserting transcript:', err.message);
      } else {
        console.log('Inserted mock transcript.');
      }
    }
  );

  // Log history
  db.run(
    `INSERT INTO histories (id, video_id, action) VALUES (?, ?, 'AI_COMPLETED')`,
    [uuidv4(), videoId],
    (err) => {
      if (err) {
        console.error('Error logging history:', err.message);
      } else {
        console.log('Logged history entry.');
      }
      db.close();
      console.log('Database seeding completed successfully.');
    }
  );
});
