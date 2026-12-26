# Quyết định kiến trúc — Valentine Trắng 14/3

## 1. Trạng thái

Các quyết định photobooth và Trung thu trước đây đã được thay thế về phạm vi. Tài liệu này ghi nhận định hướng hiện hành cho dự án **Valentine Trắng 14/3 (Hộp Nhạc Pha Lê — 3 Nhịp Lên Dây, 14 Vì Sao Trắng)**; không xác nhận mã nguồn hoặc toolchain đã tồn tại.

| ID | Quyết định | Trạng thái |
| --- | --- | --- |
| ADR-001 | Hai cảnh nối tiếp trong cùng một không gian 3D (Hộp nhạc → camera lùi & hướng lên chòm 14 vì sao) | Chấp nhận về thiết kế |
| ADR-002 | Blender MCP (hoặc công cụ 3D offline) chỉ dùng lúc sản xuất asset, không dùng trong runtime web | Chấp nhận về quy trình |
| ADR-003 | Tách lớp `app`, `features`, `domain`, `engine`, `content`, `shared` theo `folder-structure.md` | Chấp nhận về thiết kế |
| ADR-004 | TypeScript strict; Vite + React + Three.js + CSS BEM là stack đề xuất chính | Đề xuất, chờ khởi tạo |
| ADR-005 | Nguồn `.blend` trong `art/`; bản xuất thử trong `.qa/`; GLB đã QA trong `public/` | Chấp nhận về quy trình |
| ADR-006 | Cơ chế **3 nhịp lên dây → 14 vì sao định danh cố định** (1 sao = 1 lời nhắn, đếm `0/14→14/14`, mở khóa Lời kết 14/3) | Chấp nhận theo lựa chọn người dùng |
| ADR-007 | Home **Hai cánh mở** bằng DOM/CSS + SVG (`14 · 03`), tải ngầm Cảnh 1 trước khi mở | Chấp nhận về thiết kế |

## 2. Lý do và hệ quả

- **ADR-001 (Một không gian 3D liền mạch):** Giữ liên tục chuyển động từ 14 vì sao bay ra khỏi hộp nhạc lên vòm sao trên cao, tránh cắt cảnh đột ngột và không phải tải lặp tài nguyên.
- **ADR-003 (Tách lớp rõ ràng):** Domain (`story` state machine và `messages` progress) hoàn toàn thuần TypeScript, kiểm thử nhanh và độc lập khỏi React/Three.js. UI chỉ điều phối engine thông qua adapter ở tầng `app/`.
- **ADR-006 (3 nhịp & 14 vì sao cố định thay cho random):**
  - Gắn trực tiếp cặp số **3** và **14** vào cấu trúc tương tác ngày Valentine Trắng 14/3.
  - Mỗi vì sao giữ 1 lời nhắn riêng giúp người xem có động lực khám phá trọn vẹn từ `0/14` đến `14/14`, mở khóa phần thưởng cảm xúc là **Lời kết đêm 14/3**.
  - Không còn phụ thuộc phép chọn ngẫu nhiên; logic kiểm thử tập trung vào ánh xạ 1–1 (`star-01..star-14`), chống đếm trùng khi mở lại cùng một sao, điều kiện kích hoạt lời kết đúng lúc và reset sạch khi “Xem lại”.
- **ADR-007 (Home Hai cánh mở DOM/CSS):** Mở cửa nhẹ, mượt trên mọi thiết bị, kiểm soát tốt focus/accessibility, không cần dựng thêm model 3D riêng cho lớp cửa mở đầu. “Xem lại” chỉ reset về Cảnh 1, không đóng/mở cửa Home lại.

## 3. Quy tắc ghi nhận quyết định mới

Mỗi thay đổi kiến trúc cần ghi rõ: vấn đề, phương án cân nhắc, lựa chọn, trạng thái, hệ quả, bằng chứng thử nghiệm và tài liệu liên quan cần cập nhật. Luôn phân biệt rõ đề xuất thiết kế với phần đã triển khai thực tế.

Xem thêm [thiết kế kỹ thuật](technical-design.md) và [quy trình Blender](blender-workflow.md).
