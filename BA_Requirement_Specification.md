# TÀI LIỆU PHÂN TÍCH YÊU CẦU DỰ ÁN (BA REQUIREMENT SPECIFICATION)
## Dự án: Web VidScribe (Phase 1 - MVP)

Tài liệu này được biên soạn theo chuẩn phân tích nghiệp vụ (BA) chuyên nghiệp nhằm định hình toàn bộ phạm vi, chức năng, phi chức năng, luồng nghiệp vụ, cơ sở dữ liệu và API cho đội ngũ phát triển xây dựng hệ thống VidScribe MVP.

---

## 1. Yêu cầu Nghiệp vụ (Business Requirements - BRD)

### 1.1. Mục tiêu Dự án (Project Objective)
Xây dựng một nền tảng Web App nội bộ/MVP cho phép tự động chuyển đổi giọng nói trong video/âm thanh tiếng Việt thành văn bản bằng mô hình học máy **PhoWhisper-large (VinAI)** nhằm tối ưu hóa thời gian và chi phí sản xuất transcript, phụ đề (SRT, VTT) hoặc biên bản cuộc họp.

### 1.2. Đối tượng sử dụng (Target Audience)
- Nhân viên vận hành nội dung, biên tập viên video cần làm phụ đề.
- Quản trị viên quản lý kho tài nguyên lưu trữ và kiểm soát lịch sử sử dụng.

### 1.3. Lợi ích nghiệp vụ (Business Benefits)
- **Tiết kiệm thời gian:** Tự động hóa quá trình nghe và chép lại (transcribe) thủ công từ video.
- **Độ chính xác cao:** Sử dụng mô hình PhoWhisper chuyên biệt cho tiếng Việt tối ưu hóa độ chính xác so với các mô hình đa ngôn ngữ khác.
- **Tiện lợi trong vận hành:** Xuất định dạng chuẩn (SRT, VTT, TXT) tương thích ngay với các phần mềm dựng phim.

---

## 2. Yêu cầu Chức năng (Functional Requirements - FRD)

| ID | Chức năng chính | Chức năng chi tiết (Sub-features) | Mô tả chi tiết |
| :--- | :--- | :--- | :--- |
| **FR-01** | **Dashboard** | Thống kê số liệu tổng quan | Hiển thị 4 chỉ số chính: Tổng số video, số video đang xử lý (Waiting/Running), số video hoàn thành (Completed), số video lỗi (Failed). |
| | | Cập nhật Realtime | Trạng thái các số liệu trên dashboard tự động cập nhật khi trạng thái queue của video thay đổi (thông qua WebSockets hoặc Short Polling). |
| **FR-02** | **Upload Video** | Kéo thả & Chọn nhiều file | Hỗ trợ drag & drop hoặc click chọn nhiều file đồng thời. |
| | | Validate định dạng & dung lượng | Chỉ chấp nhận các file: `mp4`, `mov`, `mkv`, `avi`, `mp3`, `wav`. Kiểm tra ở Client-side trước khi upload. |
| | | Tiến trình Upload (Progress Bar) | Hiển thị thanh tiến trình tải lên theo phần trăm (%) cho từng file. |
| **FR-03** | **Queue Processing** | Xử lý hàng đợi bất đồng bộ | Khi upload hoàn thành, video tự chuyển sang trạng thái `Waiting`. Queue Engine nhận và chuyển sang `Running` khi xử lý, sau đó là `Completed` hoặc `Failed`. Không chặn UI của người dùng. |
| **FR-04** | **AI Transcription** | Tích hợp PhoWhisper-large | Chạy mô hình PhoWhisper-large để nhận diện giọng nói tiếng Việt. |
| | | Sinh Transcript & Timestamp | Đầu ra phải bao gồm đoạn text kèm mốc thời gian bắt đầu và kết thúc (timeline) chính xác dạng `[hh:mm:ss -> hh:mm:ss]`. |
| **FR-05** | **Quản lý Danh sách Video** | Bảng dữ liệu (Data Table) | Hiển thị danh sách video gồm: Tên file, Ngày upload, Thời lượng, Dung lượng, Trạng thái (Badge màu sắc tương ứng), Thời gian xử lý (s). |
| | | Bộ lọc & Tìm kiếm | Tìm kiếm nhanh theo tên file và sắp xếp (sort) theo Ngày upload, Dung lượng, Thời lượng. |
| | | Xóa video | Cho phép người dùng xóa bản ghi video, đồng thời xóa file video gốc và transcript liên quan trên hệ thống lưu trữ (storage). |
| **FR-06** | **Chi tiết Transcript** | Giao diện Timeline Editor | Hiển thị danh sách các phân đoạn (segments) văn bản kèm mốc thời gian bắt đầu/kết thúc (timeline) dưới dạng ô nhập liệu. Cho phép chỉnh sửa trực tiếp nội dung và mốc thời gian. |
| | | Quản lý Phân Đoạn | Cho phép xóa các đoạn sai hoặc gộp đoạn hiện tại với đoạn kế tiếp (Merge Down) để tối ưu hóa thời lượng và nội dung. |
| | | Copy & Download | Tích hợp nút sao chép nhanh toàn bộ văn bản và nút tải về lập trình qua CORS đảm bảo đúng tên tệp gốc. |
| **FR-07** | **Xuất dữ liệu (Export)** | Định dạng hỗ trợ | Cho phép người dùng xuất transcript ra các định dạng chuẩn: `TXT` (văn bản thuần), `SRT` (subtitles phổ biến), và `VTT` (web subtitles). |
| | | Tải theo Phân Đoạn | Cho phép người dùng tải phụ đề/văn bản theo từng phân đoạn đã chọn hoặc tải gộp cả video tùy nhu cầu. |
| **FR-08** | **Lịch sử hoạt động (History)** | Ghi nhận Audit Log | Lưu lại vết hoạt động của video bao gồm: Ngày upload, Người thực hiện, Ngày AI xử lý xong, Trạng thái xử lý, Thời gian download. |
| **FR-09** | **Quản lý File Vật lý** | Quản lý lưu trữ | Tự động phân chia thư mục lưu trữ video gốc và lưu trữ kết quả transcript để tránh xung đột file và dễ bảo trì. |

---

## 3. Yêu cầu Phi chức năng (Non-functional Requirements - NFR)

### 3.1. Tính Hiệu năng & Khả dụng (Performance & Usability)
- **Hệ thống xử lý bất đồng bộ cục bộ:** Tách biệt luồng chạy giao diện và luồng xử lý AI. Hàng đợi (Queue) sẽ chạy ở dạng in-process background worker hoặc tiến trình con chạy độc lập (Local Background Thread/Process) để không yêu cầu cài đặt Redis trên máy cá nhân, tránh làm nghẽn giao diện web.
- **Thời gian phản hồi UI:** Các thao tác cục bộ, tìm kiếm, hiển thị bảng phải phản hồi gần như tức thì (`< 100ms`).
- **Tối ưu tài nguyên Local:** Giới hạn số lượng video xử lý đồng thời tại một thời điểm (ví dụ: `Max Concurrent Jobs = 1`) để tránh quá tải CPU/GPU của máy cá nhân.

### 3.2. Tính Tin cậy & Khôi phục lỗi (Reliability & Fault Tolerance)
- **Retry Mechanism:** Nếu luồng chạy mô hình PhoWhisper gặp sự cố (như hết RAM/GPU tạm thời hoặc lỗi kết nối), hệ thống tự động retry tối đa 3 lần trước khi đánh dấu trạng thái video là `Failed`.
- **Error Logging:** Ghi log lỗi chi tiết của AI Worker vào file hệ thống để kiểm tra nguyên nhân lỗi xử lý video.

### 3.3. Tính Bảo mật & Tiện ích cục bộ
- **Chạy offline:** Hệ thống có thể hoạt động hoàn toàn offline (sau khi đã tải xong mô hình PhoWhisper từ Hugging Face về lưu cache cục bộ).
- **Kiểm soát định dạng file:** Kiểm tra định dạng file để tránh crash chương trình khi chạy local.

---

## 4. Biểu đồ Ca sử dụng (Use Cases)

### Danh sách các Actor:
- **User (Người dùng):** Biên tập viên nội dung, người dùng cuối.
- **AI Worker (Hệ thống chạy mô hình AI):** Tự động xử lý nhận dạng giọng nói.

### Các Use Case chính:

```
                  +-----------------------------------+
                  |         Hệ thống VidScribe        |
                  |                                   |
                  |   +---------------------------+   |
                  |   |    Xem Dashboard          |   |
                  |   +---------------------------+   |
                  |                 ^                 |
                  |                 | (view)          |
                  |   +---------------------------+   |
                  |   |    Upload Video/Audio     |   |
                  |   +---------------------------+   |
                  |                 |                 |
                  |                 v (triggers)      |
                  |   +---------------------------+   |      +-------------+
  +--------+      |   |    Xử lý AI & Queue       |<-------- |  AI Worker  |
  |  User  |----->|   +---------------------------+   |      +-------------+
  +--------+      |                 |                 |
                  |                 v (generates)     |
                  |   +---------------------------+   |
                  |   |   Xem/Tìm kiếm Transcript |   |
                  |   +---------------------------+   |
                  |                 |                 |
                  |                 v                 |
                  |   +---------------------------+   |
                  |   | Xuất file (TXT, SRT, VTT) |   |
                  |   +---------------------------+   |
                  |                 |                 |
                  |                 v                 |
                  |   +---------------------------+   |
                  |   |  Xóa Video & Transcript   |   |
                  |   +---------------------------+   |
                  |                                   |
                  +-----------------------------------+
```

---

## 5. Luồng Người dùng (User Flow)

```mermaid
graph TD
    A([Bắt đầu]) --> B[Truy cập Dashboard]
    B --> C{Chọn hành động?}
    C -->|Upload Video| D[Kéo thả/Chọn file video]
    D --> E{Validate định dạng hợp lệ?}
    E -->|Không| F[Hiển thị lỗi định dạng]
    F --> D
    E -->|Có| G[Bắt đầu tải lên & Hiển thị Progress Bar]
    G --> H[Upload thành công]
    H --> I[Backend nhận file & Thêm vào Queue trạng thái Waiting]
    I --> J[AI Worker chuyển trạng thái Running & xử lý PhoWhisper]
    J --> K{AI xử lý thành công?}
    K -->|Không| L[Tự động Retry tối đa 3 lần]
    L --> M{Retry thành công?}
    M -->|Không| N[Cập nhật trạng thái Failed & Ghi log lỗi]
    M -->|Có| O[Cập nhật Completed & Sinh Transcript]
    K -->|Có| O
    O --> P[Lưu Transcript vào CSDL & Storage]
    C -->|Xem danh sách| Q[Truy cập Danh sách video]
    Q --> R[Xem trạng thái / Tìm kiếm / Sắp xếp]
    R --> S{Hành động?}
    S -->|Xem chi tiết| T[Xem giao diện timeline transcript]
    T --> U[Copy transcript hoặc Chọn Export TXT/SRT/VTT]
    S -->|Xóa| V[Xác nhận xóa video & file liên quan]
    V --> W[Xóa dữ liệu & file thành công]
    N --> Q
    P --> Q
    W --> Q
```

---

## 6. Thiết kế Cơ sở dữ liệu (Database Design)

Hệ thống sử dụng cơ sở dữ liệu SQLite dạng tệp tin cục bộ (`vidscribe.db`) nằm trực tiếp trong thư mục dự án để tối ưu hóa việc phân phối, dễ dàng sao lưu, không yêu cầu cấu hình server CSDL phức tạp.

```mermaid
erDiagram
    VIDEOS ||--oI TRANSCRIPTS : "có một"
    VIDEOS ||--o{ HISTORIES : "ghi nhận vết"

    VIDEOS {
        uuid id PK
        string filename
        integer filesize "tính bằng byte"
        float duration "thời lượng tính bằng giây"
        string file_path "đường dẫn vật lý đến file video"
        string status "WAITING, RUNNING, COMPLETED, FAILED"
        integer retry_count "số lần retry khi lỗi"
        float processing_time "thời gian chạy AI tính bằng giây"
        datetime upload_date
    }

    TRANSCRIPTS {
        uuid id PK
        uuid video_id FK
        string language "vi, en..."
        text raw_transcript "toàn bộ đoạn text không timestamp"
        jsonb segments "chứa mảng [{start, end, text}]"
        string file_path "đường dẫn lưu file transcript"
        datetime created_date
    }

    HISTORIES {
        uuid id PK
        uuid video_id FK
        string action "UPLOADED, AI_STARTED, AI_COMPLETED, AI_FAILED, DOWNLOADED, DELETED"
        string user_performer "Tên người thực hiện"
        datetime created_at
    }
```

---

## 7. Danh sách API (API List Specification)

Toàn bộ các API đều trả về định dạng JSON chuẩn. Base URL: `/api/v1`

### 7.1. Nhóm API Video & Upload
- **`POST /videos/upload`**
  - **Mô tả:** Tải lên một hoặc nhiều tệp video/âm thanh.
  - **Payload:** `multipart/form-data` chứa key `files[]` (danh sách tệp tin).
  - **Response (202 Accepted):**
    ```json
    {
      "success": true,
      "message": "Files uploaded successfully and added to queue.",
      "data": [
        { "id": "uuid-1", "filename": "video1.mp4", "status": "WAITING" },
        { "id": "uuid-2", "filename": "video2.wav", "status": "WAITING" }
      ]
    }
    ```

- **`GET /videos`**
  - **Mô tả:** Lấy danh sách video kèm thông tin phân trang, tìm kiếm, lọc.
  - **Query Params:** `page`, `limit`, `search` (tên file), `status` (lọc trạng thái), `sort_by` (upload_date, filesize, duration), `order` (asc, desc).
  - **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": [...],
      "pagination": { "total": 12, "page": 1, "limit": 10 }
    }
    ```

- **`DELETE /videos/:id`**
  - **Mô tả:** Xóa video cùng tệp tin vật lý và transcript liên quan.
  - **Response (200 OK):**
    ```json
    {
      "success": true,
      "message": "Video and all related resources deleted successfully."
    }
    ```

### 7.2. Nhóm API Transcript & Export
- **`GET /videos/:id/transcript`**
  - **Mô tả:** Lấy chi tiết transcript và timeline của một video cụ thể.
  - **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": {
        "video_id": "uuid-1",
        "filename": "video1.mp4",
        "raw_transcript": "Xin chào mọi người. Hôm nay...",
        "segments": [
          { "start": 0.0, "end": 2.5, "text": "Xin chào mọi người." },
          { "start": 2.6, "end": 5.0, "text": "Hôm nay chúng ta cùng tìm hiểu..." }
        ]
      }
    }
    ```

- **`GET /videos/:id/export?format=txt|srt|vtt`**
  - **Mô tả:** Tải xuống file transcript đã xuất định dạng mong muốn.
  - **Response:** Trả về file trực tiếp (Stream download) kèm header tương ứng (`Content-Disposition`).

### 7.3. Nhóm API Dashboard & History
- **`GET /dashboard/statistics`**
  - **Mô tả:** Lấy số liệu thống kê realtime để vẽ biểu đồ và hiển thị thẻ số lượng.
  - **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": {
        "total": 24,
        "waiting": 2,
        "running": 1,
        "completed": 20,
        "failed": 1
      }
    }
    ```

- **`GET /videos/:id/history`**
  - **Mô tả:** Lấy lịch sử log hoạt động của video.
  - **Response (200 OK):**
    ```json
    {
      "success": true,
      "data": [
        { "action": "UPLOADED", "created_at": "2026-06-29T10:00:00Z" },
        { "action": "AI_STARTED", "created_at": "2026-06-29T10:00:05Z" },
        { "action": "AI_COMPLETED", "created_at": "2026-06-29T10:01:25Z" }
      ]
    }
    ```

---

## 8. Đề xuất Layout Giao diện (Wireframe Proposal)

Hệ thống được thiết kế dưới dạng ứng dụng một trang (SPA) hoặc giao diện Dashboard đa tab tiện dụng.

### 8.1. Dashboard & Upload Layout
```
+--------------------------------------------------------------------------------+
|  VidScribe Logo   [ Dashboard ]   [ Danh sách Video ]   [ Trợ giúp ]           |
+--------------------------------------------------------------------------------+
|  THỐNG KÊ REALTIME                                                            |
|  +------------------+  +------------------+  +------------------+  +---------+|
|  | Tổng số video: 24 |  | Đang xử lý: 3    |  | Thành công: 20   |  | Lỗi: 1  ||
|  +------------------+  +------------------+  +------------------+  +---------+|
|                                                                                |
|  Khu vực Kéo thả Video (Upload Area)                                           |
|  +--------------------------------------------------------------------------+  |
|  |                [Biểu tượng Upload]                                       |  |
|  |           Kéo thả các file video/audio tại đây                           |  |
|  |           Hỗ trợ: mp4, mov, mkv, avi, mp3, wav                           |  |
|  +--------------------------------------------------------------------------+  |
|  Danh sách file đang upload:                                                    |
|  - video_cuoc_hop.mp4  [||||||||||||||||-------] 65% (1.2MB/s)                 |
|  - audio_phong_van.mp3 [|||||||||||||||||||||||] 100% (Hoàn thành)              |
+--------------------------------------------------------------------------------+
```

### 8.2. Layout Danh sách Video (Video List)
```
+--------------------------------------------------------------------------------+
|  Tìm kiếm: [Nhập tên file...]   [Trạng thái: Tất cả v]  [Sắp xếp: Mới nhất v]  |
+--------------------------------------------------------------------------------+
| Tên file            | Ngày Upload | Thời lượng | Dung lượng | Trạng thái | H.Động|
+---------------------+-------------+------------+------------+------------+-------+
| video1.mp4          | 29/06/2026  | 05:20      | 45.2 MB    | COMPLETED  | [Xem] [Xóa] |
| video2.wav          | 29/06/2026  | 10:15      | 112 MB     | RUNNING    | [Xem] [Xóa] |
| video_error.avi     | 28/06/2026  | 01:45      | 15 MB      | FAILED     | [Xem] [Xóa] |
+---------------------+-------------+------------+------------+------------+-------+
| Trang 1/3   [Trước] [1] [2] [3] [Sau]                                          |
+--------------------------------------------------------------------------------+
```

### 8.3. Layout Chi tiết Transcript (Transcript Details)
```
+--------------------------------------------------------------------------------+
|  [ Quay lại danh sách ]                                                        |
|  Video: video1.mp4 (Thời lượng: 05:20 | Dung lượng: 45.2 MB)                    |
|  Nút chức năng: [ Sao chép Transcript ]  [ Xuất File: TXT | SRT | VTT ]        |
+--------------------------------------------------------------------------------+
|  TIMELINE TRANSCRIPT                                                          |
|  +--------------------------------------------------------------------------+  |
|  | [00:00 - 00:03] Xin chào quý vị và các bạn đã đến với kênh VidScribe.      |  |
|  | [00:03 - 00:08] Hôm nay chúng tôi xin giới thiệu giải pháp PhoWhisper AI.  |  |
|  | [00:08 - 00:12] Giải pháp tự động chuyển văn bản tiếng Việt cực nhanh.     |  |
|  +--------------------------------------------------------------------------+  |
+--------------------------------------------------------------------------------+
```

---

## 9. Tiêu chí Nghiệm thu (Acceptance Criteria - AC)

### AC-01: Kiểm tra định dạng & Quá trình Upload
- **Kịch bản thành công:** Người dùng chọn đồng thời 1 file `.mp4` dung lượng 20MB và 1 file `.wav` dung lượng 50MB. Hệ thống tải lên thành công, hiển thị chính xác progress bar chạy từ 0 đến 100%, ghi nhận đúng kích thước và tên file trong cơ sở dữ liệu.
- **Kịch bản thất bại:** Người dùng kéo thả 1 file `.exe` hoặc `.pdf`. Hệ thống chặn ngay tại giao diện, hiển thị thông báo lỗi "Định dạng file không hỗ trợ" và không gửi yêu cầu upload lên server.

### AC-02: Cơ chế Queue và trạng thái Realtime
- **Kịch bản:** Khi video được upload lên, trạng thái của video phải ngay lập tức được cập nhật thành `WAITING`.
- **Hành động AI:** Worker đón việc, chuyển trạng thái video thành `RUNNING`.
- **Yêu cầu:** Giao diện dashboard/list cập nhật realtime trạng thái mà không cần người dùng tải lại trang (F5).

### AC-03: Tính chính xác và xuất dữ liệu của AI Processing
- **Đầu ra:** Bản dịch giọng nói tiếng Việt từ mô hình PhoWhisper-large phải chính xác từng từ, không bị lỗi font Tiếng Việt, có kèm mốc thời gian (start, end) tính theo mili-giây hoặc giây.
- **Xuất file:**
  - File `.txt` xuất ra chỉ chứa phần chữ liên tục.
  - File `.srt` và `.vtt` xuất ra phải đúng cú pháp chuẩn thời gian (SRT: `-->`, VTT: `WEBVTT` đầu file).

### AC-04: Xử lý ngoại lệ và Retry khi chạy AI
- **Kịch bản:** Khi Worker đang chạy PhoWhisper cho video A, hệ thống bị gián đoạn (thiếu tài nguyên GPU).
- **Yêu cầu:** Worker tự động khởi động lại tiến trình xử lý cho video đó (tối đa 3 lần).
- **Trường hợp vượt quá 3 lần:** Trạng thái video được ghi nhận là `FAILED` và log lỗi chi tiết được cập nhật vào bảng `HISTORIES` để BA/Dev kiểm tra lỗi.

### AC-05: Nghiệp vụ xóa tài nguyên
- **Kịch bản:** Người dùng nhấn nút xóa video có id `uuid-1` đã xử lý xong.
- **Yêu cầu:** Dữ liệu trong 3 bảng `VIDEOS`, `TRANSCRIPTS`, `HISTORIES` (nếu có cascading) phải được cập nhật hoặc xóa đúng logic nghiệp vụ. Các tệp tin vật lý tương ứng của video gốc và file transcript trên đĩa cứng của server phải được xóa sạch hoàn toàn để giải phóng bộ nhớ.
