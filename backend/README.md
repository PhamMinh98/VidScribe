# VidScribe Backend Services

Đây là thư mục chứa mã nguồn backend của ứng dụng VidScribe.
Backend chịu trách nhiệm:
- Nhận file upload từ frontend.
- Đưa tác vụ xử lý video vào Queue (Hàng đợi).
- Cung cấp REST APIs cho frontend truy vấn trạng thái, danh sách video, chi tiết transcript và xuất file.
- Ghi nhận lịch sử (History Audit Logs) vào CSDL.

## Cấu trúc thư mục con đề xuất:
- `src/config/`: Cấu hình CSDL, Queue, Env.
- `src/controllers/`: Tiếp nhận API requests.
- `src/services/`: Nghiệp vụ chính.
- `src/repositories/`: Tương tác CSDL.
- `src/models/`: Định nghĩa Models/Schemas.
- `src/queue/`: Quản lý hàng đợi.
- `src/utils/`: Tiện ích helper.
