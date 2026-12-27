# Đặc tả UI/UX — Valentine Trắng 14/3

## 1. Bố cục theo trạng thái

Ưu tiên toàn cảnh 3D thoáng mắt; điều khiển gọn gàng, không che chiếc Hộp Nhạc Pha Lê hay chòm 14 vì sao. Hình ảnh theo [storyboard](scene-design.md), hành vi theo [luồng trải nghiệm](user-flows.md).

| Trạng thái | Nội dung và điều khiển |
| --- | --- |
| Home đang tải | Lớp kính pha lê mờ 4 góc cắt cạnh, huy hiệu `14 · 03`, tiêu đề giữa; trạng thái tải thật, nút **“Thử lại”** khi lỗi |
| Home sẵn sàng | Phía sau thấp thoáng Hộp Nhạc Pha Lê đóng nắp; nút **“Mở hộp nhạc 14/3”** căn giữa; logo nhỏ góc trên trái; nút **“Giảm chuyển động”** góc dưới phải |
| Đang mở lớp kính | Lớp kính pha lê lóe sáng tán sắc rồi tan trong suốt ra ngoài, hé lộ Cảnh 1; khóa kích hoạt lặp |
| Cảnh 1 (sẵn sàng / giữa các nhịp) | Hộp Nhạc Pha Lê ở trung tâm bàn gỗ tối vương cánh hoa trắng; chấm tiến độ `0/3 → 3/3`; lời dẫn nghiêng ngắn; nút **“Lên dây cót (1/3)”** / **(2/3)** / **(3/3)** |
| Đang lên dây / chuyển cảnh | Ưu tiên hoạt cảnh 3D, khóa nút lên dây và chưa cho chọn vì sao |
| Cảnh 2 (chòm sao 14 vì sao) | Bầu trời đêm xuân với chòm trái tim 14 vì sao đối xứng, hướng dẫn giữa trên, huy hiệu **“Đã mở: X/14”** góc trên trái, nút **“Xem lại”** góc trên phải, và nút **“Đọc lại lời kết”** (chỉ hiện sau khi mở khóa 14/14) |
| Hộp thoại lời nhắn | Hộp kính mờ tối; nhãn **“VÌ SAO SỐ X/14”**, tiêu đề tên sao, nội dung lời nhắn, nút **“Đóng”** (Desktop đặt bên phải không che chòm sao; Mobile đặt gọn ở phần đáy dưới hộp nhạc nhỏ) |
| Hộp thoại lời kết | Hộp kính mờ tối viền mảnh có `14 · 03`; tiêu đề **“Lời kết đêm 14/3”**, bức thư hồi đáp trọn vẹn, chữ ký, nút **“Đóng”** |

## 2. Thẩm mỹ, màu sắc và responsive

- Giữ không khí **đêm xuân tháng 3 ánh pha lê** xuyên suốt (xanh đêm sâu, trắng ngọc, bạc pha lê, vàng champagne, chút cánh hoa trắng hồng phấn nhẹ); **không** tự đảo thành nền sáng chói theo theme hệ thống và **không** thêm tuyết/băng mùa đông.
- **Đồng bộ 1 thiết kế giữa Desktop & Mobile:** Cùng 1 mẫu Hộp Nhạc Pha Lê cắt cạnh (`14 · 03`), cùng phong cách kính pha lê Home, cùng chòm trái tim 14 vì sao đối xứng (`1 + 6 + 1 + 6`) và cùng kiểu hộp thoại kính mờ tối.
- **Desktop:** Chòm 14 vì sao đặt thoáng lệch trái/trung tâm khi mở hộp thoại bên phải để hai phần không đè lên nhau.
- **Mobile:** Điều chỉnh FOV/khoảng cách camera để Hộp Nhạc Pha Lê và 14 vì sao nằm gọn theo chiều dọc, chừa vùng đáy cho hộp thoại kính mờ mà không che mất chòm sao.
- Hộp thoại có độ tương phản chữ tối thiểu WCAG AA, xuống dòng tự nhiên, chừa `safe-area-inset` và không che nút đóng.
- Kiểm tra hiển thị ở các chiều rộng `320`, `390`, `768`, `1440` CSS px, xoay ngang và zoom `200%`.

## 3. Tương tác và truy cập (Accessibility)

- Mọi nút điều khiển và vùng chọn của **14 vì sao** có kích thước tương tác tối thiểu **`44 × 44` CSS px**.
- Hover/focus tạo vầng sáng nhẹ cho vì sao; mobile không phụ thuộc trạng thái hover.
- Cung cấp lớp nút DOM truy cập tương đương cho **14 vì sao tương tác** theo thứ tự ổn định từ `1` đến `14`, nhãn rõ ràng kèm trạng thái:
  - Chưa mở: *“Mở lời nhắn từ vì sao số 3 — Chưa mở”*
  - Đã mở: *“Mở lại lời nhắn từ vì sao số 3 — Đã mở”*
- Hỗ trợ đầy đủ `Tab`, `Shift+Tab`, `Enter`, `Space`. Không đưa bụi sao hay cánh hoa trang trí vào vòng `Tab`.
- Hộp thoại lời nhắn và lời kết giữ vòng focus (`focus trap`); đóng bằng nút **“Đóng”** hoặc `Escape` trả focus về đúng phần tử đã kích hoạt trước đó.
- Dùng vùng thông báo `aria-live="polite"` cho câu dẫn từng nhịp lên dây và tiến độ `X/14`.
- Tôn trọng `prefers-reduced-motion` và nút bật/tắt **“Giảm chuyển động”**; tránh nhấp nháy gắt. Không tự đóng hộp thoại theo bộ đếm thời gian.

## 4. Nội dung giao diện chuẩn (`src/content/ui.vi.ts`)

- Home: **“14 · 03”** · **“Valentine Trắng — 14/3”** · **“Ba nhịp lên dây, mười bốn vì sao hồi đáp.”** · **“Chạm nhẹ để mở lớp kính pha lê, đánh thức hộp nhạc đêm 14/3.”** · **“Mở hộp nhạc 14/3”** · **“Đang chuẩn bị hộp nhạc…”**
- Cảnh 1: **“Lên dây cót (1/3)”** · **“Lên dây cót (2/3)”** · **“Lên dây cót (3/3)”** · **“Đang lên dây…”**
- Cảnh 2: **“Chạm vào từng vì sao trắng để mở lời hồi đáp”** · **“Đã mở: {count}/14”** · **“Đọc lại lời kết”** · **“Xem lại”**
- Hộp thoại & lỗi: **“Vì sao số {order}/14”** · **“Lời kết đêm 14/3”** · **“Đóng”** · **“Giảm chuyển động”** · **“Chưa thể tải khung cảnh”** · **“Chưa thể tải lời nhắn”** · **“Thử lại”**

## 5. Layout Home đã chọn — Kính Pha Lê Mờ (`14 · 03`)

Home là bố cục toàn màn hình dạng **lớp kính pha lê mờ** phủ nhẹ phía trước khung cảnh 3D Cảnh 1 (thay thế hoàn toàn thiết kế cửa mở cũ):

- **4 góc kính pha lê:** Các mảng vát pha lê cắt cạnh hình học bằng CSS/SVG ôm gọn bốn góc khung hình, phản quang bạc – trắng ngọc dịu nhẹ; vùng trung tâm trong mờ để vừa thấy thấp thoáng Hộp Nhạc Pha Lê đóng nắp phía sau, vừa đảm bảo độ tương phản cao cho chữ.
- **Trung tâm:** Huy hiệu tròn bạc `14 · 03`, nhãn **“VALENTINE TRẮNG — 14/3”**, tiêu đề *“Ba nhịp lên dây, mười bốn vì sao hồi đáp.”*, lời dẫn *“Chạm nhẹ để mở lớp kính pha lê, đánh thức hộp nhạc đêm 14/3.”* và nút CTA **“Mở hộp nhạc 14/3”** viền phát sáng vàng champagne dịu.
- **Góc trên trái:** Dấu ấn nhỏ `14 · 03`, không dùng thanh điều hướng lớn.
- **Góc dưới phải:** Nút bật/tắt **“Giảm chuyển động”**. *(Nút âm thanh chỉ bổ sung nếu sau này tích hợp âm thanh thực; hiện chưa đưa âm thanh vào phạm vi triển khai.)*
- **Sau khi nhấn CTA:** Lớp chữ trung tâm mờ đi, vầng sáng ấm lan từ tâm làm các góc kính pha lê lóe sáng tán sắc rồi tan trong suốt dần ra ngoài (~1,25 giây) để lộ rõ Cảnh 1. Kết thúc, gỡ lớp kính khỏi tương tác và vòng Tab, chuyển focus tới **“Lên dây cót (1/3)”**.
- **Mobile & Giảm chuyển động:** Mobile dùng đúng 4 góc kính pha lê thu gọn hợp lý, không sinh cuộn ngang; nếu màn hình thấp hoặc zoom `200%`, cho phép lớp nội dung cuộn dọc để không cắt CTA. Khi bật giảm chuyển động, bỏ hiệu ứng tán sắc/thu phóng dài và chuyển mờ êm sang Cảnh 1 nhưng vẫn giữ đúng thứ tự trạng thái.
- **Xem lại & Reload:** **“Xem lại”** ở Cảnh 2 trở về đầu Cảnh 1, không hiện lại lớp kính Home. Reload trang mới quay về Home.
