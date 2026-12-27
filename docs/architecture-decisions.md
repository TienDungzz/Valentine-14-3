# Quyết định kiến trúc — Valentine Trắng 14/3

## 1. Trạng thái

Các quyết định photobooth, Trung thu và cửa mở cũ đã được thay thế. Tài liệu này ghi nhận định hướng kiến trúc hiện hành cho dự án **Valentine Trắng 14/3 (Hộp Nhạc Pha Lê Đêm Xuân — 3 Nhịp Lên Dây, 14 Vì Sao Trắng)**.

| ID | Quyết định | Trạng thái |
| --- | --- | --- |
| ADR-001 | Hai cảnh nối tiếp trong cùng một không gian 3D (Hộp nhạc trên bàn gỗ tối → camera lùi & hướng lên chòm trái tim 14 vì sao đối xứng) | Đã chấp nhận |
| ADR-002 | Sản xuất model 3D tách rời (`musicbox-base`, `crystal-rose`, `windup-key`, tùy chọn `musicbox-lid`/`white-star`) bằng Meshy Desktop / Blender offline; web chỉ tải `.glb` đã QA | Đã chấp nhận |
| ADR-003 | Tách lớp `app`, `features`, `domain`, `engine`, `content`, `shared` và ép ranh giới bằng ESLint `no-restricted-imports` | Đã triển khai (Mốc 1) |
| ADR-004 | TypeScript strict + Vite + React + Three.js + CSS BEM (Stylelint + Prettier + Vitest) | Đã triển khai (Mốc 1) |
| ADR-005 | Nguồn/tham chiếu trong `art/`; bản thử từ Meshy/Blender trong `.qa/models/`; GLB đạt QA trong `public/models/` | Đã chấp nhận |
| ADR-006 | Cơ chế **3 nhịp lên dây → chòm trái tim 14 vì sao đối xứng gương (`1 + 6 + 1 + 6`)**, ánh xạ 1–1 cố định, đếm `0/14→14/14`, mở khóa Lời kết 14/3 | Đã triển khai domain (Mốc 1) |
| ADR-007 | Home **Kính pha lê mờ (`14 · 03`)** bằng DOM/CSS + SVG thay cho thiết kế 2 cánh cửa cũ; nền đêm xuân tháng 3 không tuyết mùa đông | Đã chốt theo mockup |

## 2. Lý do và hệ quả

- **ADR-001 (Một không gian 3D liền mạch & đồng bộ Desktop/Mobile):** Giữ liên tục chuyển động từ hộp nhạc lên chòm 14 vì sao, dùng chung đúng 1 bộ tài sản Hộp Nhạc Pha Lê cho cả Desktop và Mobile để tránh lệch thẩm mỹ.
- **ADR-002 (Tách 4 model `.glb` độc lập trên Meshy/Blender):** Không tạo gộp hộp nhạc đang mở + bông hồng + chìa khóa trong 1 mesh để đảm bảo nắp bản lề mở được theo 3 nhịp (`0° → 30° → 95°`), chìa khóa quay tròn đúng trục và bông hồng xoay độc lập. Chữ `14 · 03`, mặt bàn gỗ tối, cánh hoa trắng mùa xuân và bụi sao pha lê dựng trực tiếp bằng Three.js để sắc nét và nhẹ tải.
- **ADR-003 & ADR-004 (Stack & ranh giới tự động):** Đã hoàn tất cài đặt ở Mốc 1 (Vite 8, React, TypeScript 6 strict, Three.js, ESLint 9 với rule khóa import ngược tầng, Stylelint BEM, Vitest).
- **ADR-006 (3 nhịp & 14 vì sao đối xứng gương):** Tọa độ 14 vì sao sinh theo trục đối xứng dọc (`1 hõm trên + 6 trái + 1 đỉnh dưới + 6 phải = 14`), đảm bảo hình trái tim cân đối tuyệt đối trên mọi tỷ lệ màn hình.
- **ADR-007 (Đổi Home sang Kính pha lê mờ & bỏ tuyết mùa đông):** Ngày 14/3 thuộc mùa xuân nên loại bỏ hoàn toàn yếu tố tuyết rơi, hoa băng và 2 cánh cửa cũ. Lớp kính pha lê cắt cạnh 4 góc ăn khớp trực tiếp với chất liệu pha lê của hộp nhạc và 14 vì sao, đồng thời hé lộ sớm không gian 3D ngay từ màn mở đầu.

## 3. Quy tắc ghi nhận quyết định mới

Mỗi thay đổi kiến trúc cần ghi rõ: vấn đề, phương án cân nhắc, lựa chọn, trạng thái thực tế, hệ quả và tài liệu cần cập nhật. Không đánh dấu “Đã triển khai” khi chưa có mã nguồn và kết quả kiểm chứng thật.

Xem thêm [thiết kế kỹ thuật](technical-design.md) và [quy trình mô hình 3D](blender-workflow.md).
