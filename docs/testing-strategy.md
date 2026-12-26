# Chiến lược kiểm thử — Valentine Trắng 14/3

Đây là kế hoạch kiểm chứng áp dụng khi có bản dựng, chưa phải báo cáo test đã chạy.

## 1. Hình ảnh và liên tục không gian 3D

1. **Cảnh 1:** Nhìn rõ Hộp Nhạc Pha Lê trắng, chìa khóa lên dây, nắp bản lề, bông hồng pha lê và nền đêm tuyết nhẹ trên cả desktop và mobile.
2. **3 nhịp lên dây cót:**
   - Nhịp 1: chìa khóa xoay đúng trục, nắp hé mở không xuyên thân hộp, ánh sáng ấm bật lên, 4 vì sao đầu bay lên.
   - Nhịp 2: nắp mở rộng hơn, bông hồng pha lê bắt đầu xoay, thêm 5 vì sao bay lên (tổng 9).
   - Nhịp 3: hộp nhạc rực sáng cùng bụi pha lê, thêm 5 vì sao cuối bay lên (đủ 14).
3. **Chuyển cảnh:** Camera lùi ra thu nhỏ hộp nhạc xuống mép dưới và hướng lên theo chòm 14 vì sao trong cùng một không gian 3D, không cắt cảnh hay giật vị trí.
4. **Cảnh 2:** Cả 14 vì sao nằm gọn trong vùng nhìn trên desktop và mobile, không chồng lấn vùng chạm, phân biệt rõ trạng thái **chưa mở** và **đã mở** cùng đường nối sáng chòm sao.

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
  - Ngay khi đóng hộp thoại của vì sao thứ 14 vừa mở lần đầu: chòm sao sáng trọn vẹn và hộp thoại **“Lời kết đêm 14/3”** tự động mở đúng 1 lần.
  - Sau khi đóng lời kết: mở lại bất kỳ sao nào rồi đóng **không** tự bật lại hộp thoại lời kết; người dùng mở lại chủ động qua nút **“Đọc lại lời kết”**.
- **Xem lại (`resetStory`):**
  - Đóng mọi hộp thoại đang mở, đưa tiến độ về `0/3` và `0/14`, khóa lại lời kết, đưa hộp nhạc/vì sao/camera về `scene1Ready` (không quay lại màn cửa Home).

## 3. Home — Hai cánh mở (`14 · 03`)

- Lần đầu mở trang có hai cánh khép kín, dấu ấn `14 · 03`, tiêu đề/CTA căn giữa, logo góc trên trái, nút giảm chuyển động góc dưới phải.
- Khi tải chậm hoặc tải lỗi: không mở vào cảnh chưa sẵn sàng; hiện trạng thái tải thật và nút **“Thử lại”** hoạt động đúng.
- Nhấn CTA một lần chỉ mở cửa; mở xong mới hiện và đưa focus tới **“Lên dây cót (1/3)”**, chưa tự chạy nhịp 1.
- Nhấn nhanh CTA không chạy trùng hiệu ứng; ẩn tab, resize hoặc bật giảm chuyển động giữa lúc mở không làm kẹt lớp che.
- Khi cửa đóng, `Tab` không chạm được các điều khiển cảnh bên dưới; sau khi mở, lớp cửa không còn trong vòng `Tab`.
- Giảm chuyển động vẫn hoàn tất chuyển vào Cảnh 1 mà không phụ thuộc sự kiện `transitionend`.
- Mobile mở ngang mượt, không sinh thanh cuộn ngang; màn hình thấp/zoom `200%` vẫn tiếp cận được CTA bằng cuộn dọc.
- **“Xem lại”** về Cảnh 1 không đóng/mở cửa lại; reload trang mới trở về Home.

## 4. Thiết bị, truy cập (A11y) và độ ổn định

- **Trình duyệt & kích thước:** Chrome/Edge desktop, Safari iOS, Chrome Android; kiểm tra `320`, `390`, `768`, `1440` CSS px, xoay ngang, zoom `200%` và `safe-area-inset`.
- **Truy cập:** Kiểm tra kích thước vùng chạm ≥ `44 × 44` CSS px cho toàn bộ nút và 14 vì sao; thứ tự `Tab` ổn định `1 → 14`; `Enter`/`Space` mở sao; `Escape`/“Đóng” đóng hộp thoại và trả focus đúng chỗ; screen reader đọc đúng nhãn trạng thái *“Chưa mở”* / *“Đã mở”* và tiến độ `X/14`.
- **Độ ổn định:** Thử tải lỗi/retry, ẩn tab giữa lúc lên dây hoặc chuyển camera, resize khi đang mở hộp thoại. Lặp tối thiểu 5–10 vòng **3 nhịp → mở sao → Xem lại** để kiểm tra không tăng dần bộ nhớ, số mesh hay event listener. Ghi kết quả đo thực tế trước khi phát hành.
