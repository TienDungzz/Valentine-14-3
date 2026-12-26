# Cổng kiểm tra chất lượng — Valentine Trắng 14/3

## 1. Trạng thái

Workspace hiện chưa có mã nguồn ứng dụng hay `package.json`. Các cổng kiểm tra dưới đây là tiêu chuẩn bắt buộc áp dụng xuyên suốt quá trình triển khai, không phải kết quả đã chạy. Xem chi tiết cùng [quy chuẩn code](coding-standards.md) và [chiến lược kiểm thử](testing-strategy.md).

## 2. Ma trận cổng kiểm tra

| Phạm vi thay đổi | Kiểm tra bắt buộc |
| --- | --- |
| Tài liệu (`docs/`) | UTF-8, liên kết nội bộ hợp lệ, nhất quán phạm vi 14/3 (3 nhịp, 14 vì sao, Lời kết 14/14) và trạng thái thực tế |
| Domain lời nhắn (`domain/messages`) | Validation đủ 3 câu dẫn + 14 sao (`star-01..star-14`) + 1 lời kết; tra cứu đúng 1–1; chống ID trùng / text trống; chống đếm trùng tiến độ |
| State machine (`domain/story`) | Đủ chuỗi chuyển trạng thái `homeLoading → scene2Ready`, khóa kích hoạt trùng trong `openingDoors`/`winding`/`transitioning`, kích hoạt lời kết đúng 1 lần khi đóng sao thứ 14, reset sạch về `0/3` và `0/14` |
| UI & Truy cập (`features/`) | Responsive (`320–1440px`, xoay ngang, zoom 200%), vùng chạm ≥ `44 × 44px`, Tab/Enter/Space/Escape, focus trap & trả focus, `prefers-reduced-motion` |
| Tài nguyên 3D (`art/`, `public/`) | Nguồn/giấy phép, đơn vị mét, pivot chuẩn (`musicbox_lid`, `windup_key`, `centerpiece_pivot`, `white_star`), QA trong `.qa/` và kiểm chứng trực tiếp trên loader web |
| Engine 3D (`engine/`) | Một render loop duy nhất, pause/resume khi ẩn tab, chỉ hit-test 14 sao, không rò rỉ tài nguyên sau nhiều lần “Xem lại” |
| Phát hành | `build`, `typecheck`, `lint`, `lint:css`, `format:check`, `test`, smoke test trọn luồng 14/3 trên desktop & mobile, kiểm tra sạch artifact |

## 3. Công cụ dự kiến & nguyên tắc báo cáo

Khi khởi tạo ứng dụng, khai báo đầy đủ các script chuẩn hóa cho cả local và CI: `build`, `typecheck`, `lint`, `lint:css`, `format:check`, `test` (unit + integration) và `test:e2e`. Bổ sung script kiểm tra `assets-manifest.json` và kích thước bundle khi có dữ liệu thực.

Mọi báo cáo kiểm tra cần ghi rõ thiết bị/trình duyệt, cấu hình render, kết quả thực tế và những mục chưa kiểm tra. Không đánh dấu “đạt” cho bước chưa chạy và không dùng ảnh preview Blender thay thế kiểm thử trên trình duyệt.
