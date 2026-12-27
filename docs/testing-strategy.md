# Chiến lược kiểm thử — Valentine Trắng 14/3

Kế hoạch kiểm chứng cho toàn bộ trải nghiệm **Hộp Nhạc Pha Lê Đêm Xuân — 3 Nhịp Lên Dây, 14 Vì Sao Trắng**. Hiện mới chạy unit test tầng `domain/` và `content/` ở Mốc 1; các hạng mục UI, 3D và E2E sẽ được kiểm chứng khi triển khai Mốc 2–5.

## 1. Hình ảnh, mùa xuân 14/3 và liên tục không gian 3D

1. **Đồng bộ Desktop & Mobile:** Cùng 1 mẫu Hộp Nhạc Pha Lê cắt cạnh (`14 · 03`), cùng bối cảnh đêm xuân tháng 3 trên mặt bàn gỗ tối vương cánh hoa trắng và bụi sao pha lê (không có tuyết hay hoa băng mùa đông).
2. **3 nhịp lên dây cót:**
   - Nhịp 1: chìa khóa xoay đúng trục, nắp hé mở ~30° không xuyên thân hộp, ánh vàng champagne bật lên, 4 vì sao đầu bay lên.
   - Nhịp 2: nắp mở ~95°, bông hồng pha lê xoay đều đúng tâm đế, thêm 5 vì sao bay lên (tổng 9).
   - Nhịp 3: hộp nhạc rực sáng cùng bụi pha lê và cánh hoa trắng, thêm 5 vì sao cuối bay lên (đủ 14).
3. **Chuyển cảnh:** Camera lùi ra thu nhỏ hộp nhạc xuống bệ gỗ tối ở mép dưới và hướng lên chòm sao trong cùng một không gian 3D, không cắt cảnh hay giật vị trí.
4. **Cảnh 2 (chòm 14 vì sao đối xứng):**
   - Kiểm tra đủ **14 vì sao** xếp hình trái tim **đối xứng gương tuyệt đối** (`1 sao hõm trên + 6 sao trái + 1 sao đỉnh dưới + 6 sao phải = 14`), không chồng lấn vùng chạm hay bị hộp thoại che khuất trên cả Desktop và Mobile.
   - Phân biệt rõ sao chưa mở (trắng ngọc + nét bạc mảnh) và sao đã mở (vàng champagne + nét vàng ấm).

## 2. Logic 3 nhịp, 14 vì sao và Lời kết (Unit & Integration)

- **Validation dữ liệu:** Phát hiện ngay nếu danh sách không đúng 3 câu dẫn, không đủ 14 vì sao, trùng ID (`star-01..star-14`), sai thứ tự hoặc có chuỗi rỗng; hiển thị thông báo lỗi/thử lại, không mở hộp thoại trống.
- **3 nhịp lên dây:**
  - Nhấn nhanh liên tiếp trong `winding` không làm nhảy cóc hoặc chạy 2 nhịp chồng nhau.
  - Đủ 3 nhịp mới tự chuyển sang `transitioning`; không cho chọn vì sao trước khi đạt `scene2Ready`.
- **Ánh xạ 1–1 & tiến độ `0/14 → 14/14`:**
  - Chọn `star-01` đến `star-14` luôn trả về đúng lời nhắn gắn cố định với ID đó.
  - Mở lần đầu 1 vì sao tăng `openedStarIds.size` thêm 1.
  - Mở lại một vì sao đã mở trước đó vẫn hiển thị đúng lời nhắn nhưng **không tăng thêm bộ đếm** (luôn trong `[0, 14]`).
  - Re-render, resize hoặc hoạt cảnh nền không làm đổi nội dung hộp thoại đang mở.
- **Lời kết đặc biệt (`14/14`):**
  - Chưa đủ 14 sao: nút **“Đọc lại lời kết”** chưa hiển thị và không thể kích hoạt lời kết.
  - Ngay khi đóng hộp thoại của vì sao thứ 14 vừa mở lần đầu: chòm sao nối sáng vàng trọn vẹn và hộp thoại **“Lời kết đêm 14/3”** tự động mở đúng 1 lần.
  - Sau khi đóng lời kết: mở lại bất kỳ sao nào rồi đóng **không** tự bật lại lời kết; người dùng mở lại chủ động qua nút **“Đọc lại lời kết”**.
- **Xem lại (`resetStory`):**
  - Đóng mọi hộp thoại đang mở, đưa tiến độ về `0/3` và `0/14`, khóa lại lời kết, đưa hộp nhạc/vì sao/camera về `scene1Ready` (không hiện lại lớp kính Home).

## 3. Home — Kính pha lê mờ (`14 · 03`)

- Lần đầu mở trang hiển thị lớp kính pha lê mờ có 4 góc cắt cạnh, thấp thoáng Hộp Nhạc Pha Lê đóng nắp phía sau, huy hiệu `14 · 03`, tiêu đề/CTA căn giữa, logo góc trên trái và nút **“Giảm chuyển động”** góc dưới phải.
- Khi tải chậm hoặc tải lỗi: không mở lớp kính vào cảnh chưa sẵn sàng; hiện trạng thái tải thật và nút **“Thử lại”** hoạt động đúng.
- Nhấn CTA một lần chỉ làm tan lớp kính; mở xong mới hiện và đưa focus tới **“Lên dây cót (1/3)”**, chưa tự chạy nhịp 1.
- Nhấn nhanh CTA không chạy trùng hiệu ứng; ẩn tab, resize hoặc bật giảm chuyển động giữa lúc mở kính không gây kẹt lớp phủ.
- Khi lớp kính đang phủ, `Tab` không chạm được các điều khiển cảnh bên dưới; sau khi mở xong, lớp kính không còn trong vòng `Tab`.
- Giảm chuyển động vẫn hoàn tất chuyển vào Cảnh 1 mà không phụ thuộc sự kiện `transitionend`.
- Mobile giữ bố cục kính pha lê cân đối, không sinh cuộn ngang; màn hình thấp/zoom `200%` vẫn tiếp cận được CTA bằng cuộn dọc.
- **“Xem lại”** về Cảnh 1 không hiện lại lớp kính Home; reload trang mới trở về Home.

## 4. Thiết bị, truy cập (A11y) và độ ổn định

- **Trình duyệt & kích thước:** Chrome/Edge desktop, Safari iOS, Chrome Android; kiểm tra `320`, `390`, `768`, `1440` CSS px, xoay ngang, zoom `200%` và `safe-area-inset`.
- **Truy cập:** Kiểm tra kích thước vùng chạm ≥ `44 × 44` CSS px cho toàn bộ nút và 14 vì sao; thứ tự `Tab` ổn định `1 → 14`; `Enter`/`Space` mở sao; `Escape`/“Đóng” đóng hộp thoại và trả focus đúng chỗ; screen reader đọc đúng nhãn trạng thái *“Chưa mở”* / *“Đã mở”* và tiến độ `X/14`.
- **Độ ổn định:** Thử tải lỗi/retry, ẩn tab giữa lúc mở kính, lên dây hoặc chuyển camera, resize khi đang mở hộp thoại. Lặp tối thiểu 5–10 vòng **3 nhịp → mở sao → Xem lại** để kiểm tra không tăng dần bộ nhớ, số mesh hay event listener. Ghi kết quả đo thực tế trước khi phát hành.
