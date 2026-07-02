# VidScribe - AI Vietnamese Speech to Text Transcription

VidScribe là một ứng dụng Web cục bộ (Local Web App) cho phép tự động chuyển đổi giọng nói tiếng Việt trong video và âm thanh thành văn bản với mốc thời gian (timestamp) chính xác dạng timeline. Ứng dụng hỗ trợ chỉnh sửa trực tiếp transcript và tải phụ đề về máy cá nhân với các định dạng phổ biến (`TXT`, `SRT`, `VTT`).

---

## 🛠️ Công Nghệ Sử Dụng (Tech Stack)

### Backend
- **Node.js** & **Express**
- **SQLite3** (Cơ sở dữ liệu cục bộ nhỏ gọn, không yêu cầu cài đặt server DB)
- **Multer** (Quản lý tải lên tệp tin)
- **CORS** (Hỗ trợ truy cập chéo nguồn từ giao diện React)

### Frontend
- **React** (Vite làm build tool nhanh gọn)
- **Vanilla CSS** & **Lucide React** (Biểu tượng và giao diện tối hiện đại, hỗ trợ hiệu ứng kính mờ Glassmorphism)

### AI Worker
- **Python 3.10**
- **Faster-Whisper** (Tối ưu hóa mô hình OpenAI Whisper để dịch và xuất mốc thời gian nhanh chóng cục bộ trên CPU/GPU Nvidia CUDA)

---

## 💻 Hướng Dẫn Chạy Cục Bộ (Local Development - Khuyên Dùng)

### Yêu Cầu Hệ Thống
- **Node.js** >= 18
- **Python** >= 3.10 (cho Worker AI)
- **FFmpeg** (để xử lý video/audio)

### 1. Khởi động Backend
```bash
cd backend
npm install
node src/config/seed.js   # Tạo dữ liệu mẫu (chạy lần đầu)
npm run dev               # Backend chạy tại http://localhost:3000
```

### 2. Khởi động Frontend
```bash
cd frontend
npm install
npm run dev               # Frontend chạy tại http://localhost:5173
```

### 3. Khởi động Worker (Tùy chọn - cần khi muốn dịch video thật)
```bash
cd worker
pip install -r requirements.txt
python worker.py
```

---

## 🐳 Hướng Dẫn Chạy Bằng Docker (Tùy Chọn)

Dự án được container hóa hoàn chỉnh qua Docker Compose, tự động kết nối frontend, backend và worker.

### 1. Khởi động các dịch vụ
```bash
docker compose up -d
```
Hệ thống sẽ build và chạy 3 container:
- **Frontend**: Hoạt động trên cổng [http://localhost:5173](http://localhost:5173)
- **Backend**: Hoạt động trên cổng [http://localhost:3000](http://localhost:3000)
- **Worker**: Chạy ngầm xử lý hàng đợi chuyển đổi giọng nói

### 2. Khởi tạo dữ liệu mẫu chạy thử ngay (Seeding)
```bash
docker compose exec backend node src/config/seed.js
```

### 3. Dừng tất cả container
```bash
docker compose down
```

---

## ✨ Các Tính Năng Nổi Bật

### Giai Đoạn 1 (v1.0 - v1.1)
- **Dashboard Realtime**: Thống kê số lượng video chờ xử lý, đang dịch, dịch xong hay lỗi.
- **Timeline Editor**: Cho phép sửa văn bản và mốc thời gian trực tiếp bằng các ô nhập liệu mượt mà.
- **Xóa & Gộp Phân Đoạn**: Hỗ trợ xóa các phân đoạn dịch sai hoặc gộp đoạn hiện tại với đoạn sau (Merge Down).
- **Tải File**: Xuất dữ liệu `TXT`/`SRT`/`VTT` theo từng phân đoạn hoặc gộp cả video.

### Giai Đoạn 2 (v1.2)
- **Trình phát video tích hợp**: Video/Audio player trực tiếp trên giao diện, hỗ trợ Click-to-Seek và Auto-Highlight.
- **Bố cục 3 hàng kiểu YouTube Studio**: Thanh điều khiển trên cùng, 2 cột giữa (player + transcript list), timeline ngang dưới cùng.
- **Timeline Track có Zoom**: Thanh trượt phóng to/thu nhỏ, vạch chia thời gian động, playhead realtime.

### Kế Hoạch Phát Triển (Roadmap)
- **Speaker Diarization**: Tự động nhận diện và gán nhãn người nói (Speaker 1, Speaker 2...).
- **Nút điều khiển video trên Timeline**: Play/Pause/Next/Previous segment ngay tại timeline track.
- **Dịch đa ngôn ngữ**: Hỗ trợ thêm tiếng Anh, Nhật, Hàn.
- **Xuất phụ đề nhúng video**: Burn subtitle vào video gốc.
