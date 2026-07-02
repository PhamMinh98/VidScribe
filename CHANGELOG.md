# Nhật Ký Thay Đổi (Changelog) - VidScribe

Tất cả các thay đổi quan trọng đối với dự án VidScribe sẽ được ghi nhận tại đây.

---

## [1.1.0] - 2026-07-02

### 📌 Điểm Mới (Added)
- **Giao diện chỉnh sửa phụ đề (Timeline Editor)**:
  - Tích hợp các ô nhập số trực quan để điều chỉnh thời gian **Bắt đầu (Start)** và **Kết thúc (End)** đến 2 chữ số thập phân cho từng phân đoạn.
  - Hỗ trợ **Xóa đoạn** bất kỳ bị dịch sai hoặc dư thừa trên giao diện.
  - Hỗ trợ **Gộp đoạn (Merge Down)** gộp đoạn hiện tại với đoạn liền sau để tối ưu hóa thời lượng hiển thị phụ đề và nối chuỗi ký tự tự động.
  - Nút **Lưu thay đổi** nổi bật với hiệu ứng nhấp nháy (pulse) xuất hiện mỗi khi có thay đổi chưa lưu để đồng bộ dữ liệu vào SQLite và tệp JSON vật lý.
- **Tải theo phân đoạn hoặc gộp cả video**:
  - Hỗ trợ xuất và tải tệp TXT/SRT của đoạn 10 phút đang chọn riêng biệt hoặc tải bản gộp toàn bộ video.
- **Dữ liệu mẫu chạy thử nghiệm local (Local Database Seeding)**:
  - Thêm tệp kịch bản `backend/src/config/seed.js` để nạp bản ghi video mẫu đã hoàn thành dịch cùng nội dung transcript.
  - Cho phép chạy thử nghiệm ngay lập tức toàn bộ tính năng chỉnh sửa và xuất file mà không cần chờ chạy mô hình AI.

### 🔧 Sửa Lỗi (Fixed)
- **Lỗi tải tệp không đúng định dạng & Tên UUID**:
  - Khắc phục triệt để lỗi `"Invalid character in header content ["Content-Disposition"]"` bằng cách sử dụng tiêu chuẩn RFC 5987 (`filename*=UTF-8''` kết hợp `encodeURIComponent`) cho tệp tin chứa tiếng Việt có dấu.
  - Cấu hình phơi bày tiêu đề `Content-Disposition` trong CORS backend (`exposedHeaders`).
  - Thay thế liên kết `<a>` trực tiếp bằng hàm tải lập trình `handleDownload` ở frontend, đọc tiêu đề phản hồi để tải tệp với tên gốc có đuôi định dạng (`.txt`, `.srt`, `.vtt`) thay vì tải về tệp tên UUID không định dạng.
- **Lỗi Exec format error trong Docker**:
  - Tạo các tệp `.dockerignore` ở backend và frontend để loại bỏ thư mục `node_modules` cục bộ của Windows khỏi quá trình sao chép của Docker, đảm bảo máy ảo Linux xây dựng đúng các gói module native SQLite3.

---

## [1.0.0] - 2026-07-02

### 🚀 Bản Phát Hành Đầu Tiên (Initial MVP Release)
- **Dashboard**: Thống kê số lượng video chờ dịch, đang dịch, thành công và thất bại.
- **Upload File**: Tải lên nhiều tệp tin video/âm thanh cùng lúc kèm thanh tiến trình.
- **Chuyển đổi giọng nói (Speech-to-Text)**: Hàng đợi xử lý bất đồng bộ kết nối worker Python sử dụng Faster-Whisper để nhận dạng giọng nói tiếng Việt.
- **Danh sách quản lý**: Quản lý trạng thái, tìm kiếm tên file và xóa dữ liệu.
