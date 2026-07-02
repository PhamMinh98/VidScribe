const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../shared/vidscribe.db');
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../../shared/uploads');

// Ensure parent directories exist
if (!fs.existsSync(path.dirname(dbPath))) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
}
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
    db.run('PRAGMA foreign_keys = ON;');
  }
});

// Run DB Initializations in serialized mode
db.serialize(() => {
  // 1. VIDEOS Table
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

  // 2. TRANSCRIPTS Table
  db.run(`
    CREATE TABLE IF NOT EXISTS transcripts (
      id TEXT PRIMARY KEY,
      video_id TEXT UNIQUE NOT NULL,
      language TEXT DEFAULT 'vi',
      raw_transcript TEXT NOT NULL,
      segments TEXT NOT NULL, -- JSON string representation of [{start, end, text}]
      file_path TEXT NOT NULL,
      created_date TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )
  `);

  // 3. HISTORIES Table
  db.run(`
    CREATE TABLE IF NOT EXISTS histories (
      id TEXT PRIMARY KEY,
      video_id TEXT NOT NULL,
      action TEXT NOT NULL,
      user_performer TEXT DEFAULT 'LocalUser',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
    )
  `);

  // Migration: Add missing columns if database was created previously
  db.run(`ALTER TABLE videos ADD COLUMN model TEXT DEFAULT 'small'`, (err) => {
    // Ignore if column already exists
  });
  db.run(`ALTER TABLE videos ADD COLUMN split_segments INTEGER DEFAULT 1`, (err) => {
    // Ignore if column already exists
  });
  db.run(`ALTER TABLE videos ADD COLUMN current_chunk INTEGER DEFAULT 0`, (err) => {
    // Ignore if column already exists
  });
});

module.exports = db;
