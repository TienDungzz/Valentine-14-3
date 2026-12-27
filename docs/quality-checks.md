# Cổng kiểm tra chất lượng — Valentine Trắng 14/3

## 1. Trạng thái

Nền tảng kiểm tra tự động đã được thiết lập ở **Mốc 1** trong `package.json`:
- `npm run check`: chạy lần lượt `typecheck` (`tsc -p tsconfig.app.json` + `tsconfig.node.json`), `lint` (ESLint 9 + `jsx-a11y` + khóa ranh giới tầng), `lint:css` (Stylelint BEM), `format:check` (Prettier) và `test` (Vitest).
- `npm run build`: đóng gói production bằng Vite 8 (tách chunk `vendor-react` và `vendor-three`).

Các hạng mục UI, 3D runtime và E2E bên dưới được kiểm chứng dần khi triển khai Mốc 2–5. Xem cùng [quy chuẩn code](coding-standards.md) và [chiến lược kiểm thử](testing-strategy.md).

## 2. Ma trận cổng kiểm tra

| Phạm vi thay đổi | Kiểm tra bắt buộc |
| --- | --- |
| Tài liệu (`docs/`) | UTF-8, liên kết nội bộ hợp lệ, nhất quán thiết kế Đêm Xuân Kính Pha Lê 14/3 (Home Kính pha lê mờ, 3 nhịp, 14 sao đối xứng, Lời kết 14/14, không tuyết mùa đông) |
| Domain lời nhắn (`domain/messages`) | Validation đủ 3 câu dẫn + 14 sao (`star-01..star-14`) + 1 lời kết; tra cứu đúng 1–1; chống ID trùng / text trống; chống đếm trùng tiến độ |
| State machine (`domain/story`) | Đủ chuỗi chuyển trạng thái `homeLoading → homeReady → revealingCrystal → scene1Ready → winding (1..3) → transitioning → scene2Ready`, khóa kích hoạt trùng, mở lời kết đúng 1 lần khi đóng sao thứ 14, reset sạch về `0/3` và `0/14` |
| UI & Truy cập (`features/`) | Responsive (`320–1440px`, xoay ngang, zoom 200%), đồng bộ Desktop/Mobile, vùng chạm ≥ `44 × 44px`, Tab/Enter/Space/Escape, focus trap & trả focus, `prefers-reduced-motion` |
| Tài nguyên 3D (`.qa/models/` → `public/`) | Nguồn/giấy phép, tách đúng 4 bộ phận (`musicbox-base`, `crystal-rose`, `windup-key`, `musicbox-lid`), đơn vị mét, pivot bản lề/trục xoay chuẩn, kiểm chứng trực tiếp trên loader Three.js |
| Engine 3D (`engine/`) | Một render loop duy nhất, pause/resume khi ẩn tab, chỉ hit-test 14 sao, chòm trái tim đối xứng gương `1+6+1+6`, không rò rỉ tài nguyên sau nhiều lần “Xem lại” |
| Phát hành | `npm run check`, `npm run build`, smoke test trọn luồng 14/3 trên desktop & mobile, kiểm tra sạch artifact không lẫn `.qa/` hay `art/` |

## 3. Nguyên tắc báo cáo

Mọi báo cáo kiểm tra cần ghi rõ thiết bị/trình duyệt, cấu hình render, kết quả thực tế và những mục chưa kiểm tra. Không đánh dấu “đạt” cho bước chưa chạy và không dùng ảnh preview Meshy/Blender thay thế kiểm thử trên trình duyệt.
