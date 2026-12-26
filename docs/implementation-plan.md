# Kế hoạch triển khai — Valentine Trắng 14/3

Đây là kế hoạch thực thi mục tiêu, chưa đánh dấu hạng mục nào đã hoàn thành. Phạm vi theo [yêu cầu sản phẩm](product-requirements.md), hình ảnh và nội dung theo [storyboard](scene-design.md).

## 1. Lộ trình 5 mốc chính

| Mốc | Đầu ra chính | Điều kiện hoàn thành (DoD) |
| --- | --- | --- |
| **1. Nền tảng & Domain lõi** | Khởi tạo stack (Vite + React + TS strict + Three.js + CSS BEM); cấu trúc thư mục; state machine `domain/story`; logic `domain/messages` (3 câu dẫn, 14 sao, 1 lời kết); bộ nội dung `content/*.vi.ts`; cấu hình lint/typecheck/test | Chạy xanh toàn bộ unit test cho state machine (3 nhịp, 14/14, chống đếm trùng, mở khóa lời kết, reset); các lệnh `build`/`typecheck`/`lint`/`test` hoạt động |
| **2. Home Hai cánh mở & Blockout Cảnh 1** | Màn `features/home-entry/` (`14 · 03`) tải ngầm Cảnh 1 + trạng thái lỗi/thử lại; dựng blockout 3D Hộp Nhạc Pha Lê trên mặt bàn tuyết; camera responsive desktop/mobile; nút “Lên dây cót (1/3)” | Mở cửa mượt → `scene1Ready` → focus đúng nút lên dây; không mở vào cảnh trống; không lộ cảnh dưới cửa; bố cục rõ trên cả desktop lẫn mobile |
| **3. 3 Nhịp Lên Dây & Chuyển cảnh liền mạch** | Hoạt cảnh chìa khóa xoay 3 vòng, nắp hộp mở dần, bông hồng pha lê xoay, 14 vì sao bay lên theo đợt `4 + 5 + 5`; hiển thị 3 câu dẫn; camera timeline lùi & hướng lên vòm 14 vì sao | Tay/nút bị khóa khi đang chạy nhịp; 3 nhịp đồng bộ mượt, chuyển camera liền mạch trong cùng scene graph; giảm chuyển động vẫn đi trọn sang Cảnh 2 |
| **4. Cảnh 2 (14 Vì Sao) & Lời Kết 14/14** | Chòm 14 vì sao (`star-01..star-14`) phân biệt trạng thái chưa mở/đã mở + đường nối sáng; lớp nút DOM truy cập được; `MessageDialog`; bộ đếm `0/14 → 14/14`; `FinaleLetter` mở tự động khi đóng sao thứ 14 + nút “Đọc lại lời kết”; nút “Xem lại” | Mở đúng lời nhắn 1–1 theo từng sao; mở lại sao cũ không tăng tiến độ; đủ 14/14 kích hoạt lời kết đúng 1 lần; “Xem lại” đặt lại sạch về `0/3` và `0/14` ở Cảnh 1 |
| **5. Nâng cấp mỹ thuật 3D, A11y & Tối ưu** | Hoàn thiện model/vật liệu pha lê, tuyết rơi, ánh sáng đêm 14/3 (qua Blender MCP / QA `.qa/` → `public/`); kiểm thử responsive (`320–1440px`, zoom 200%), bàn phím, screen reader, tab ẩn, rò rỉ bộ nhớ & tối ưu FPS mobile | Đạt đầy đủ các hạng mục trong [chiến lược kiểm thử](testing-strategy.md) và [cổng kiểm tra chất lượng](quality-checks.md); không rò rỉ tài nguyên khi lặp “Xem lại” |

## 2. Nguyên tắc triển khai

- **Chạy thông luồng sớm (Vertical Slice trước, mỹ thuật sâu sau):** Ở Mốc 2–4 ưu tiên dựng hình học 3D gọn nhẹ (procedural/blockout) để kiểm chứng sớm cảm giác 3 nhịp lên dây, chuyển camera và độ dễ chạm của 14 vì sao trên mobile; sau đó nâng cấp model chi tiết từ Blender qua quy trình `.qa/` → `public/` ở Mốc 5 (hoặc song song khi Mốc 3–4 ổn định).
- **Quy trình tài nguyên 3D:** Áp dụng đúng [quy trình Blender MCP](blender-workflow.md) cho các collection `PROP_MusicBox`, `PROP_WindupKey`, `PROP_Centerpiece`, `PROP_WhiteStar`, `ENV_WinterTable`. Mọi bản xuất thử qua `.qa/` kiểm trên loader web trước khi vào `public/`.
- **Loại bỏ hoàn toàn phạm vi cũ:** Không triển khai bất kỳ tính năng photobooth hay kịch bản Trung thu nào trong các mốc này.
