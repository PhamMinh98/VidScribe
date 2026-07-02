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

## 🚀 Hướng Dẫn Chạy Dự Án Bằng Docker (Khuyên Dùng)

Dự án được container hóa hoàn chỉnh qua Docker Compose, tự động kết nối frontend, backend và worker.

### 1. Khởi động các dịch vụ
Di chuyển vào thư mục dự án và khởi chạy lệnh:
```bash
docker compose up -d
```
Hệ thống sẽ build và chạy 3 container:
- **Frontend**: Hoạt động trên cổng [http://localhost:5173](http://localhost:5173)
- **Backend**: Hoạt động trên cổng [http://localhost:3000](http://localhost:3000)
- **Worker**: Chạy ngầm xử lý hàng đợi chuyển đổi giọng nói

### 2. Khởi tạo dữ liệu mẫu chạy thử ngay (Seeding)
Sau khi các container đã hoạt động, chạy lệnh sau để nạp dữ liệu mẫu vào cơ sở dữ liệu để test ngay tính năng chỉnh sửa và tải tệp mà không cần chờ chuyển đổi video thật:
```bash
docker compose exec backend node src/config/seed.js
```

---

## 💻 Hướng Dẫn Chạy Cục Bộ (Không Dùng Docker)

### 1. Khởi động Backend
1. Di chuyển vào thư mục `backend/`:
   ```bash
   cd backend
   npm install
   ```
2. Chạy lệnh seeding khởi tạo DB:
   ```bash
   node src/config/seed.js
   ```
3. Chạy backend ở chế độ phát triển:
   ```bash
   npm run dev
   ```
   Backend sẽ lắng nghe tại cổng `http://localhost:3000`.

### 2. Khởi động Frontend
1. Di chuyển vào thư mục `frontend/`:
   ```bash
   cd ../frontend
   npm install
   ```
2. Khởi động frontend:
   ```bash
   npm run dev
   ```
   Truy cập giao diện tại `http://localhost:5173`.

---

## ✨ Các Tính Năng Nổi Bật Giai Đoạn 1

- **Dashboard Realtime**: Thống kê số lượng video chờ xử lý, đang dịch, dịch xong hay lỗi.
- **Timeline Editor**: Cho phép sửa văn bản và mốc thời gian trực tiếp bằng các ô nhập liệu mượt mà.
- **Xóa & Gộp Phân Đoạn**: Hỗ trợ xóa các phân đoạn dịch sai hoặc gộp đoạn hiện tại với đoạn sau (Merge Down) để tối ưu độ dài phụ đề.
- **Tải File Lập Trình An Toàn**: Xuất dữ liệu `TXT`/`SRT`/`VTT` trực tiếp theo từng phân đoạn đã chọn hoặc tải gộp cả video, đảm bảo đúng tên tệp gốc chéo nguồn (CORS-safe).
