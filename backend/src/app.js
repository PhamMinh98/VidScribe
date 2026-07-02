const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const multer = require('multer');
const fs = require('fs');
const videoController = require('./controllers/video.controller');

const app = express();
const PORT = process.env.PORT || 3000;
const uploadDir = process.env.UPLOAD_DIR || path.join(__dirname, '../shared/uploads');

// Ensure upload directory exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

// Filter by supported types: mp4, mov, mkv, avi, mp3, wav
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.mp4', '.mov', '.mkv', '.avi', '.mp3', '.wav'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Supported formats: ${allowedExtensions.join(', ')}`), false);
  }
};

const upload = multer({ 
  storage, 
  fileFilter,
  limits: { fileSize: 1024 * 1024 * 1024 } // 1GB Limit
});

// ─── Security Middlewares ───
// [FIX #5] Helmet: HTTP security headers (X-Content-Type-Options, X-Frame-Options, CSP, etc.)
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' } // Cho phép frontend load media cross-origin
}));

// [FIX #3] CORS: Whitelist chỉ frontend origin thay vì mở toàn bộ
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  exposedHeaders: ['Content-Disposition']
}));

// [FIX #8] Giới hạn kích thước JSON body 1MB chống DoS payload lớn
app.use(express.json({ limit: '1mb' }));

// [FIX #4] Rate Limiting: chống DoS / brute-force
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  max: 200, // Tối đa 200 request/IP/15 phút
  message: { success: false, message: 'Quá nhiều yêu cầu, vui lòng thử lại sau.' }
});
app.use('/api/', apiLimiter);

// Rate limit riêng cho upload (chặt hơn)
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 phút
  max: 10, // Tối đa 10 upload/phút
  message: { success: false, message: 'Bạn đang upload quá nhanh, hãy chờ 1 phút.' }
});

// [FIX #2] Static uploads: tắt directory listing, giới hạn dotfiles
app.use('/uploads', express.static(uploadDir, {
  dotfiles: 'deny',
  index: false
}));

// ─── UUID Validation Middleware ───
// [FIX #9] Validate UUID format trước khi xử lý
const isValidUUID = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// ─── Routes v1 ───
const router = express.Router();

router.post('/videos/upload', uploadLimiter, upload.array('files[]'), (req, res) => videoController.uploadVideos(req, res));
router.get('/videos', (req, res) => videoController.getVideos(req, res));
router.get('/videos/:id/transcript', (req, res) => {
  if (!isValidUUID(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ID format' });
  videoController.getTranscript(req, res);
});
router.put('/videos/:id/transcript', (req, res) => {
  if (!isValidUUID(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ID format' });
  videoController.updateTranscript(req, res);
});
router.delete('/videos/:id', (req, res) => {
  if (!isValidUUID(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ID format' });
  videoController.deleteVideo(req, res);
});
router.get('/videos/:id/export', (req, res) => {
  if (!isValidUUID(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ID format' });
  videoController.exportTranscript(req, res);
});
router.post('/videos/:id/process', (req, res) => {
  if (!isValidUUID(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ID format' });
  videoController.processVideo(req, res);
});
router.post('/videos/:id/pause', (req, res) => {
  if (!isValidUUID(req.params.id)) return res.status(400).json({ success: false, message: 'Invalid ID format' });
  videoController.pauseVideo(req, res);
});
router.get('/dashboard/statistics', (req, res) => videoController.getStats(req, res));

app.use('/api/v1', router);

// [FIX #7] Error Handling: ẩn chi tiết lỗi trong production
app.use((err, req, res, next) => {
  console.error('Express Error:', err.message);
  res.status(500).json({ 
    success: false, 
    message: process.env.NODE_ENV === 'production' 
      ? 'Lỗi hệ thống nội bộ' 
      : err.message 
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`VidScribe Backend running on http://0.0.0.0:${PORT}`);
});
