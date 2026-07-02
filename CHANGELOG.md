# Nhật Ký Thay Đổi (Changelog) - VidScribe

Tất cả các thay đổi quan trọng đối với dự án VidScribe sẽ được ghi nhận tại đây.

---

## [1.2.0] - 2026-07-02

### 📌 Điểm Mới (Added)
- **Trình phát video tích hợp (Interactive Media Player)**:
  - Tích hợp trình phát video/audio trực tiếp trên giao diện chi tiết transcript.
  - Hỗ trợ **Click-to-Seek**: nhấp vào nhãn "Bắt đầu" của bất kỳ đoạn phụ đề bên phải để nhảy trình phát tới mốc thời gian đó ngay lập tức.
  - **Auto-Highlight**: phân đoạn phụ đề đang phát được tự động làm nổi bật (highlight) với viền tím và bóng đổ, cuộn vào tầm nhìn (auto-scroll).
- **Bố cục 3 hàng kiểu YouTube Studio (3-Row Layout)**:
  - **Hàng 1 (Top)**: Thanh điều khiển tập trung toàn bộ nút thao tác (Quay lại, Lưu, Sao chép, Tải file TXT/SRT/VTT theo đoạn hoặc gộp).
  - **Hàng 2 (Middle)**: Chia 2 cột — Cột trái chứa video player, thông tin file, chunk selector; Cột phải chứa danh sách timeline transcript cuộn dọc.
  - **Hàng 3 (Bottom)**: Dòng thời gian trực quan ngang (Horizontal Timeline Track).
- **Dòng thời gian trực quan có zoom (Zoomable Horizontal Timeline Track)**:
  - Thanh trượt zoom (Thu nhỏ ↔ Phóng to) cho phép thay đổi tỷ lệ pixel/giây từ 5px đến 80px.
  - Hiển thị vạch chia thời gian động (Dynamic Grid Ticks) với nhãn thời gian tự động điều chỉnh khoảng cách theo mức zoom.
  - Đường playhead màu đỏ di chuyển realtime theo tiến trình video.
  - Nhấp vào bất kỳ vị trí nào trên timeline track để seek video đến thời điểm đó.
  - Các block phân đoạn (segment blocks) hiển thị tỷ lệ chính xác theo thời lượng, block đang phát được highlight.
- **Backend phục vụ file tĩnh**:
  - Thêm route `/uploads` phục vụ file media tĩnh để trình phát video frontend truy cập trực tiếp.
  - Trả thêm trường `file_path` trong API `getTranscript` để frontend xây dựng URL media.

### 🔧 Sửa Lỗi (Fixed)
- **Docker .dockerignore**: Tạo file `.dockerignore` ở backend và frontend để loại bỏ `node_modules` Windows khỏi quá trình build Docker, sửa lỗi `Exec format error` trên Alpine Linux.

### 🎨 Cải Thiện Giao Diện (UI/UX Improvements)
- Thông tin metadata video (tên file, thời lượng, dung lượng, thời gian AI xử lý) được hiển thị trong khung thông tin riêng biệt dưới video player.
- Chunk selector được chuyển xuống dưới thông tin video với giao diện compact hơn.
- Hướng dẫn nhanh "Click-to-Seek" hiển thị ngay dưới video player.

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
