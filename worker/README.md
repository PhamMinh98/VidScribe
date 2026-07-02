# VidScribe AI Worker Services

Thư mục này chứa mã nguồn của AI Worker chạy mô hình **PhoWhisper-large (VinAI)** để chuyển đổi giọng nói tiếng Việt thành văn bản có kèm timeline (timestamps).

Worker sẽ:
- Lắng nghe các tác vụ từ Queue do Backend gửi tới.
- Tự động tải và cache mô hình PhoWhisper-large từ Hugging Face.
- Thực thi nhận diện giọng nói, tách mốc thời gian (segments).
- Lưu kết quả transcript vào CSDL hoặc ghi nhận lại vào thư mục lưu trữ chia sẻ.
- Tự động thực hiện cơ chế Retry tối đa 3 lần nếu có lỗi xảy ra trong quá trình inference.
