const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

function getVideoDuration(filePath) {
  try {
    const output = execFileSync('ffprobe', [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      filePath
    ], { encoding: 'utf8' });
    return parseFloat(output.trim()) || 0;
  } catch (err) {
    console.error('Failed to get video duration via ffprobe:', err.message);
    return 0;
  }
}

class VideoController {
  // Helper to run query returning a promise for clean OOP style
  static queryRun(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this);
      });
    });
  }

  static queryGet(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  static queryAll(sql, params = []) {
    return new Promise((resolve, reject) => {
      db.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // Upload video(s)
  async uploadVideos(req, res) {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ success: false, message: 'No files uploaded' });
      }

      const results = [];
      for (const file of req.files) {
        const id = uuidv4();
        const filename = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const filesize = file.size;
        const file_path = file.path;

        // Insert into videos table
        await VideoController.queryRun(
          `INSERT INTO videos (id, filename, filesize, file_path, status) VALUES (?, ?, ?, ?, 'PENDING')`,
          [id, filename, filesize, file_path]
        );

        // Add history log
        await VideoController.queryRun(
          `INSERT INTO histories (id, video_id, action) VALUES (?, ?, 'UPLOADED')`,
          [uuidv4(), id]
        );

        results.push({ id, filename, status: 'PENDING' });
      }

      return res.status(202).json({
        success: true,
        message: 'Files uploaded successfully and added to queue.',
        data: results
      });
    } catch (error) {
      console.error('Upload error:', error);
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Get list of videos
  async getVideos(req, res) {
    try {
      const search = req.query.search || '';
      const status = req.query.status || '';
      const sortBy = req.query.sort_by || 'upload_date';
      const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

      let sql = `SELECT * FROM videos WHERE filename LIKE ?`;
      const params = [`%${search}%`];

      if (status) {
        sql += ` AND status = ?`;
        params.push(status);
      }

      // Safe sorting keys to prevent SQL Injection
      const validSortKeys = ['filename', 'upload_date', 'filesize', 'duration', 'processing_time'];
      const actualSortKey = validSortKeys.includes(sortBy) ? sortBy : 'upload_date';
      sql += ` ORDER BY ${actualSortKey} ${order}`;

      const rows = await VideoController.queryAll(sql, params);
      return res.json({ success: true, data: rows });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Get single video details and transcript
  async getTranscript(req, res) {
    try {
      const { id } = req.params;
      const video = await VideoController.queryGet(`SELECT * FROM videos WHERE id = ?`, [id]);
      if (!video) {
        return res.status(404).json({ success: false, message: 'Video not found' });
      }

      const transcript = await VideoController.queryGet(`SELECT * FROM transcripts WHERE video_id = ?`, [id]);
      
      let chunks = [];
      if (transcript && transcript.file_path && fs.existsSync(transcript.file_path)) {
        try {
          const fileContent = JSON.parse(fs.readFileSync(transcript.file_path, 'utf8'));
          chunks = fileContent.chunks || [];
        } catch (fileErr) {
          console.error('Failed to read chunks from transcript file:', fileErr.message);
        }
      }
      
      return res.json({
        success: true,
        data: {
          video_id: video.id,
          filename: video.filename,
          file_path: video.file_path,
          duration: video.duration,
          status: video.status,
          raw_transcript: transcript ? transcript.raw_transcript : '',
          segments: transcript ? JSON.parse(transcript.segments) : [],
          chunks: chunks
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Delete video and all related assets
  async deleteVideo(req, res) {
    try {
      const { id } = req.params;
      const video = await VideoController.queryGet(`SELECT * FROM videos WHERE id = ?`, [id]);
      if (!video) {
        return res.status(404).json({ success: false, message: 'Video not found' });
      }

      // Delete physical files
      if (fs.existsSync(video.file_path)) {
        fs.unlinkSync(video.file_path);
      }

      const transcript = await VideoController.queryGet(`SELECT * FROM transcripts WHERE video_id = ?`, [id]);
      if (transcript && fs.existsSync(transcript.file_path)) {
        fs.unlinkSync(transcript.file_path);
      }

      // Delete records from database (Cascading is active, but we write it out clearly)
      await VideoController.queryRun(`DELETE FROM transcripts WHERE video_id = ?`, [id]);
      await VideoController.queryRun(`DELETE FROM histories WHERE video_id = ?`, [id]);
      await VideoController.queryRun(`DELETE FROM videos WHERE id = ?`, [id]);

      return res.json({ success: true, message: 'Video and all related resources deleted successfully.' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Export transcript (TXT, SRT, VTT)
  async exportTranscript(req, res) {
    try {
      const { id } = req.params;
      const format = (req.query.format || 'txt').toLowerCase();
      const chunkIndexStr = req.query.chunk_index;
      
      const video = await VideoController.queryGet(`SELECT * FROM videos WHERE id = ?`, [id]);
      if (!video) {
        return res.status(404).json({ success: false, message: 'Video not found' });
      }

      const transcript = await VideoController.queryGet(`SELECT * FROM transcripts WHERE video_id = ?`, [id]);
      if (!transcript) {
        return res.status(404).json({ success: false, message: 'Transcript not generated yet' });
      }

      let segments = JSON.parse(transcript.segments);
      let outputText = '';
      let mimeType = 'text/plain';
      let extension = 'txt';
      let filenameSuffix = '';

      if (chunkIndexStr !== undefined && chunkIndexStr !== 'null' && chunkIndexStr !== '') {
        const chunkIndex = parseInt(chunkIndexStr, 10);
        if (transcript.file_path && fs.existsSync(transcript.file_path)) {
          try {
            const fileContent = JSON.parse(fs.readFileSync(transcript.file_path, 'utf8'));
            const chunks = fileContent.chunks || [];
            if (chunks[chunkIndex]) {
              segments = chunks[chunkIndex].segments;
              filenameSuffix = `_chunk_${chunkIndex + 1}`;
            }
          } catch (fileErr) {
            console.error('Failed to read chunks for export:', fileErr.message);
          }
        }
      }

      const formatTimeSRT = (seconds) => {
        const date = new Date(seconds * 1000);
        const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
        const mm = String(date.getUTCMinutes()).padStart(2, '0');
        const ss = String(date.getUTCSeconds()).padStart(2, '0');
        const ms = String(date.getUTCMilliseconds()).padStart(3, '0');
        return `${hh}:${mm}:${ss},${ms}`;
      };

      const formatTimeVTT = (seconds) => {
        const date = new Date(seconds * 1000);
        const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
        const mm = String(date.getUTCMinutes()).padStart(2, '0');
        const ss = String(date.getUTCSeconds()).padStart(2, '0');
        const ms = String(date.getUTCMilliseconds()).padStart(3, '0');
        return `${hh}:${mm}:${ss}.${ms}`;
      };

      if (format === 'srt') {
        mimeType = 'text/srt';
        extension = 'srt';
        outputText = segments.map((seg, idx) => {
          return `${idx + 1}\n${formatTimeSRT(seg.start)} --> ${formatTimeSRT(seg.end)}\n${seg.text}\n`;
        }).join('\n');
      } else if (format === 'vtt') {
        mimeType = 'text/vtt';
        extension = 'vtt';
        outputText = 'WEBVTT\n\n' + segments.map((seg, idx) => {
          return `${idx + 1}\n${formatTimeVTT(seg.start)} --> ${formatTimeVTT(seg.end)}\n${seg.text}\n`;
        }).join('\n');
      } else {
        // raw txt
        if (chunkIndexStr !== undefined && chunkIndexStr !== 'null' && chunkIndexStr !== '') {
          outputText = segments.map(seg => seg.text).join(' ');
        } else {
          outputText = transcript.raw_transcript;
        }
      }

      const baseName = path.parse(video.filename).name;
      const safeFilename = encodeURIComponent(`${baseName}${filenameSuffix}.${extension}`);

      res.setHeader('Content-Type', `${mimeType}; charset=utf-8`);
      res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${safeFilename}`);
      return res.send(outputText);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Update transcript (segments and raw text)
  async updateTranscript(req, res) {
    try {
      const { id } = req.params;
      const { segments } = req.body;

      if (!segments || !Array.isArray(segments)) {
        return res.status(400).json({ success: false, message: 'Segments must be an array' });
      }

      const video = await VideoController.queryGet(`SELECT * FROM videos WHERE id = ?`, [id]);
      if (!video) {
        return res.status(404).json({ success: false, message: 'Video not found' });
      }

      const transcript = await VideoController.queryGet(`SELECT * FROM transcripts WHERE video_id = ?`, [id]);
      if (!transcript) {
        return res.status(404).json({ success: false, message: 'Transcript not found' });
      }

      const raw_transcript = segments.map(seg => seg.text).join(' ');
      const segmentsJson = JSON.stringify(segments);

      // Update DB
      await VideoController.queryRun(
        `UPDATE transcripts SET raw_transcript = ?, segments = ? WHERE video_id = ?`,
        [raw_transcript, segmentsJson, id]
      );

      // Update physical file
      if (transcript.file_path && fs.existsSync(transcript.file_path)) {
        try {
          const fileContent = JSON.parse(fs.readFileSync(transcript.file_path, 'utf8'));
          fileContent.raw = raw_transcript;
          fileContent.segments = segments;

          if (fileContent.chunks && Array.isArray(fileContent.chunks)) {
            fileContent.chunks.forEach(chunk => {
              chunk.segments = segments.filter(seg => seg.start >= chunk.start && seg.start < chunk.end);
              chunk.raw = chunk.segments.map(seg => seg.text).join(' ');
            });
          }

          fs.writeFileSync(transcript.file_path, JSON.stringify(fileContent, null, 2), 'utf8');
        } catch (fileErr) {
          console.error('Failed to update transcript file:', fileErr.message);
        }
      }

      // Log history
      await VideoController.queryRun(
        `INSERT INTO histories (id, video_id, action) VALUES (?, ?, 'TRANSCRIPT_UPDATED')`,
        [uuidv4(), id]
      );

      return res.json({ success: true, message: 'Transcript updated successfully' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }


  // Trigger processing
  async processVideo(req, res) {
    try {
      const { id } = req.params;
      const { model, split_segments } = req.body;
      const video = await VideoController.queryGet(`SELECT * FROM videos WHERE id = ?`, [id]);
      if (!video) {
        return res.status(404).json({ success: false, message: 'Video not found' });
      }

      if (video.status !== 'PENDING' && video.status !== 'FAILED' && video.status !== 'PAUSED') {
        return res.status(400).json({ success: false, message: 'Video is already queued or processed' });
      }

      const splitVal = (split_segments === false || split_segments === 0) ? 0 : 1;
      await VideoController.queryRun(
        `UPDATE videos SET status = 'WAITING', retry_count = 0, model = ?, progress = 0, split_segments = ? WHERE id = ?`,
        [model || 'small', splitVal, id]
      );
      await VideoController.queryRun(`INSERT INTO histories (id, video_id, action) VALUES (?, ?, 'QUEUED')`, [uuidv4(), id]);

      return res.json({ success: true, message: 'Video added to processing queue.' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Pause processing
  async pauseVideo(req, res) {
    try {
      const { id } = req.params;
      const video = await VideoController.queryGet(`SELECT * FROM videos WHERE id = ?`, [id]);
      if (!video) {
        return res.status(404).json({ success: false, message: 'Video not found' });
      }

      if (video.status !== 'RUNNING' && video.status !== 'WAITING') {
        return res.status(400).json({ success: false, message: 'Only running or waiting videos can be paused' });
      }

      await VideoController.queryRun(`UPDATE videos SET status = 'PAUSED' WHERE id = ?`, [id]);
      await VideoController.queryRun(`INSERT INTO histories (id, video_id, action) VALUES (?, ?, 'PAUSED')`, [uuidv4(), id]);

      return res.json({ success: true, message: 'Video processing paused.' });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  // Get dashboard stats
  async getStats(req, res) {
    try {
      const stats = await VideoController.queryGet(`
        SELECT 
          COUNT(*) as total,
          SUM(case when status = 'PENDING' then 1 else 0 end) as pending,
          SUM(case when status = 'WAITING' then 1 else 0 end) as waiting,
          SUM(case when status = 'RUNNING' then 1 else 0 end) as running,
          SUM(case when status = 'PAUSED' then 1 else 0 end) as paused,
          SUM(case when status = 'COMPLETED' then 1 else 0 end) as completed,
          SUM(case when status = 'FAILED' then 1 else 0 end) as failed
        FROM videos
      `);

      return res.json({
        success: true,
        data: {
          total: stats.total || 0,
          pending: stats.pending || 0,
          waiting: stats.waiting || 0,
          running: stats.running || 0,
          paused: stats.paused || 0,
          completed: stats.completed || 0,
          failed: stats.failed || 0
        }
      });
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = new VideoController();
