# QUY ĐỊNH MÃ NGUỒN VÀ TIÊU CHUẨN LẬP TRÌNH (CODING STANDARDS & CLEAN CODE GUIDELINES)
## Dự án: Web VidScribe

Tài liệu này định nghĩa các quy tắc cốt lõi về cấu trúc code, phong cách lập trình (Coding Convention), Lập trình hướng đối tượng (OOP), và các tiêu chuẩn Clean Code áp dụng bắt buộc cho toàn bộ đội ngũ phát triển dự án VidScribe.

---

## 1. Quy tắc Lập trình Hướng đối tượng (OOP Rules)

Hệ thống backend và các dịch vụ AI Worker của VidScribe phải được xây dựng dựa trên tư duy hướng đối tượng rõ ràng, sử dụng các Class để đóng gói logic và dữ liệu.

### 1.1. Đóng gói (Encapsulation)
- Tránh để lộ trạng thái trực tiếp của đối tượng. Sử dụng các access modifier (`private`, `protected`, `public`) hoặc getters/setters khi cần thiết.
- Không để các logic tính toán nghiệp vụ (Domain Logic) rải rác ngoài Class. Hãy đóng gói chúng vào chính Model hoặc Service chịu trách nhiệm.

### 1.2. Kế thừa & Đa hình (Inheritance & Polymorphism)
- Ưu tiên sử dụng **Composition** (Thành phần) hơn **Inheritance** (Kế thừa) để tránh sự liên kết quá chặt chẽ (tight coupling).
- Sử dụng Interface hoặc Abstract Class để định nghĩa các contract chung. Ví dụ: Định nghĩa `ITranscriptor` cho AI Worker để sau này dễ dàng hoán đổi mô hình PhoWhisper sang Whisper-large-v3, Whisper API hoặc Google Cloud Speech-to-Text mà không làm thay đổi logic nghiệp vụ cốt lõi.

### 1.3. Áp dụng Nguyên lý SOLID
- **S - Single Responsibility Principle (Đơn nhiệm):** Mỗi class chỉ nên chịu trách nhiệm cho một tác vụ duy nhất.
  - *Ví dụ:* Không viết chung logic upload file, logic kiểm tra định dạng và logic xử lý DB trong cùng một hàm controller. Hãy tách thành `UploadService`, `ValidationService`, và `VideoRepository`.
- **O - Open/Closed Principle (Mở/Đóng):** Có thể mở rộng chức năng của class mà không sửa đổi mã nguồn gốc của nó.
- **L - Liskov Substitution Principle (Thay thế Liskov):** Các lớp con phải thay thế được lớp cha mà không làm hỏng tính đúng đắn của chương trình.
- **I - Interface Segregation Principle (Phân tách Interface):** Không bắt buộc một class cài đặt các method của interface mà nó không sử dụng. Chia nhỏ các interface lớn thành các interface nhỏ chuyên biệt.
- **D - Dependency Inversion Principle (Đảo ngược phụ thuộc):** Module mức cao không nên phụ thuộc vào module mức thấp. Cả hai nên phụ thuộc vào abstractions.
  - *Ví dụ:* Inject interface `IVideoRepository` vào class `VideoService`, không khởi tạo trực tiếp instance `new VideoRepository()` bên trong service.

---

## 2. Tiêu chuẩn Clean Code

### 2.1. Quy tắc đặt tên (Naming Conventions)
- **Class / Interface / Type:** Sử dụng **PascalCase** (ví dụ: `VideoService`, `ITranscriptor`, `UploadController`).
- **Function / Method / Variable:** Sử dụng **camelCase** (ví dụ: `uploadVideo()`, `processingTime`, `videoRepository`).
- **Database Table / Column:** Sử dụng **snake_case** (ví dụ: `video_id`, `processing_time`, `upload_date`).
- **Tên mang ý nghĩa rõ ràng:** Tránh đặt tên biến một chữ cái (như `x`, `y`, `temp`) ngoại trừ các biến lặp ngắn trong vòng for (`i`, `j`).
  - *Sai:* `const d = v.d;`
  - *Đúng:* `const videoDuration = video.duration;`

### 2.2. Quy tắc viết Hàm (Functions Rules)
- **Độ dài hàm:** Hàm nên ngắn gọn (lý tưởng là dưới 30 dòng code). Nếu vượt quá, hãy cân nhắc phân tách nhỏ (Refactor) thành các hàm con.
- **Tham số đầu vào:** Tối đa 3 tham số. Nếu cần truyền nhiều thông tin hơn, hãy đóng gói chúng vào một đối tượng (Object/DTO - Data Transfer Object).
- **Hàm thuần khiết (Pure Functions):** Cố gắng thiết kế các hàm tính toán, định dạng dữ liệu là các hàm thuần khiết để dễ dàng viết Unit Test độc lập.

### 2.3. Tránh Trùng lặp (DRY - Don't Repeat Yourself)
- Không copy-paste các đoạn code xử lý giống nhau. Gom chúng vào thư mục `helpers/`, `utils/` hoặc viết method dùng chung trong Class.

### 2.4. Tránh Tối ưu hóa Sớm (YAGNI - You Aren't Gonna Need It)
- MVP Phase 1 không triển khai các tính năng ngoài phạm vi (như AI Summary, Speaker Diarization, Multi-user). Không viết code dự phòng hay tạo các bảng CSDL phục vụ cho các tính năng này khi chưa có yêu cầu cụ thể.

### 2.5. Xử lý Lỗi & Log (Error Handling & Logging)
- Luôn sử dụng khối lệnh `try-catch` hoặc xử lý promise rejection ở các điểm kết nối I/O (Database, File System, Network).
- Không được để catch block rỗng (`catch (e) {}` mà không làm gì). Phải ghi log hoặc ném lại lỗi (re-throw) kèm ngữ cảnh cụ thể.
- Phân tách rõ ràng giữa Log debug (chỉ hiển thị ở môi trường Dev) và Log error hệ thống.

---

## 3. Cấu trúc Thư mục Dự án Đề xuất

Để đáp ứng quy tắc OOP và Clean Code, dự án được cấu trúc theo mô hình phân lớp rõ ràng (Layered Architecture), tối ưu hóa để chạy trực tiếp trên môi trường local cá nhân (sử dụng SQLite và Local Queue nội bộ):

```
vidscribe-root/
│
├── backend/                  # Mã nguồn Backend (Node.js/Express hoặc Python FastAPI)
│   ├── src/
│   │   ├── config/           # Cấu hình hệ thống (database SQLite, paths lưu trữ)
│   │   ├── controllers/      # Tiếp nhận HTTP requests từ frontend
│   │   ├── services/         # Chứa Business Logic (xử lý nghiệp vụ chính)
│   │   ├── repositories/     # Tương tác trực tiếp với SQLite Database (Data Access Layer)
│   │   ├── models/           # Định nghĩa cấu trúc thực thể OOP (Database Schemas/Models)
│   │   ├── queue/            # Quản lý hàng đợi cục bộ (Local in-process Queue hoặc SQLite-based Queue)
│   │   ├── utils/            # Thư viện helper dùng chung (định dạng, ghi log, validate)
│   │   └── app.js            # Khởi tạo Web server chạy ở localhost:port
│   ├── tests/                # Unit Tests & Integration Tests
│   └── package.json
│
├── worker/                   # AI Worker (Tiến trình Python xử lý PhoWhisper-large cục bộ)
│   ├── model/                # Script tải và cache mô hình PhoWhisper vào ổ đĩa local
│   ├── transcriber.py        # Logic xử lý AI (nhận diện giọng nói, tách timestamp)
│   ├── task_processor.py     # Lắng nghe queue cục bộ và thực thi tác vụ xử lý tuần tự
│   └── requirements.txt      # Thư viện Python (torch, transformers, vinai-phowhisper...)
│
└── frontend/                 # Mã nguồn Frontend (React/Vue/Vite chạy ở localhost:port)
    ├── src/
    │   ├── assets/           # Style css, hình ảnh, icons
    │   ├── components/       # Các UI Component dùng chung (Button, Table, ProgressBar...)
    │   ├── views/            # Các trang giao diện chính (Dashboard, VideoList, Detail)
    │   ├── services/         # API client kết nối backend cục bộ
    │   └── App.jsx           # Điểm khởi đầu ứng dụng
    └── package.json
```

---

## 4. Quy trình Quản lý Mã nguồn (Git & Workflow)

- **Nhánh chính (Main branch):** `main` hoặc `master` (chỉ chứa code đã chạy ổn định và được release).
- **Nhánh phát triển (Development branch):** `develop` (nhánh tích hợp các tính năng mới để test).
- **Nhánh tính năng (Feature branches):** Tạo nhánh mới từ `develop` theo chuẩn đặt tên: `feature/feature-name` (ví dụ: `feature/upload-video`, `feature/ai-transcribe`).
- **Commit Message Standard:**
  - `feat: <mô tả>`: Khi thêm tính năng mới.
  - `fix: <mô tả>`: Khi sửa lỗi.
  - `refactor: <mô tả>`: Khi tối ưu hóa, cấu trúc lại code mà không thay đổi tính năng.
  - `docs: <mô tả>`: Cập nhật tài liệu, comment.
