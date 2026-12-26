# Đặc tả UI/UX — Valentine Trắng 14/3

## 1. Bố cục theo trạng thái

Ưu tiên toàn cảnh 3D thoáng mắt; điều khiển gọn gàng, không che chiếc Hộp Nhạc Pha Lê hay vùng chọn 14 vì sao. Hình ảnh theo [storyboard](scene-design.md), hành vi theo [luồng trải nghiệm](user-flows.md).

| Trạng thái | Nội dung và điều khiển |
| --- | --- |
| Home đang tải | Hai cánh trắng pha lê khép kín, dấu ấn `14 · 03`, tiêu đề giữa; trạng thái tải thật, nút **“Thử lại”** khi lỗi |
| Home sẵn sàng | Nút **“Mở hộp nhạc 14/3”** căn giữa hai cánh; logo nhỏ góc trên trái; nút giảm chuyển động góc dưới phải |
| Đang mở cửa | Hai cánh trượt ngang sang hai bên hé lộ Cảnh 1; khóa kích hoạt lặp |
| Cảnh 1 (sẵn sàng / giữa các nhịp) | Hộp Nhạc Pha Lê ở trung tâm; thanh tiến độ nhỏ `0/3 → 3/3`; nút **“Lên dây cót (1/3)”** / **(2/3)** / **(3/3)**; lời dẫn ngắn sau mỗi nhịp |
| Đang lên dây / chuyển cảnh | Ưu tiên hoạt cảnh 3D, khóa nút lên dây và chưa cho chọn vì sao |
| Cảnh 2 (chòm sao 14 vì sao) | Bầu trời 14 vì sao trắng, hướng dẫn ngắn, bộ đếm **“Đã mở: X/14”**, nút **“Xem lại”**, và nút **“Đọc lại lời kết”** (chỉ hiện sau khi mở khóa 14/14) |
| Hộp thoại lời nhắn | Tiêu đề **“Vì sao số X/14”** + tên ngắn của sao, nội dung lời nhắn, nút **“Đóng”** |
| Hộp thoại lời kết | Tiêu đề **“Lời kết đêm 14/3”**, bức thư hồi đáp trọn vẹn, chữ ký, nút **“Đóng”** |

## 2. Thẩm mỹ, màu sắc và responsive

- Giữ không khí đêm tuyết trắng ánh pha lê xuyên suốt; **không** tự đảo thành nền sáng chói theo theme hệ thống.
- **Desktop:** Khung nhìn rộng tôn lên hộp nhạc ở Cảnh 1 và vòng chòm 14 vì sao thoáng đều ở Cảnh 2.
- **Mobile:** Điều chỉnh FOV/khoảng cách camera và bố cục 14 vì sao gọn trong vùng nhìn dọc, đảm bảo 14 điểm sao không chồng lấn nhau và dễ chạm bằng ngón tay.
- Hộp thoại có nền kính mờ tối đủ độ tương phản (tối thiểu chuẩn WCAG AA cho chữ), chữ xuống dòng dễ đọc, chừa `safe-area-inset` và không che nút đóng.
- Kiểm tra hiển thị ở các chiều rộng `320`, `390`, `768`, `1440` CSS px, xoay ngang và zoom `200%`.

## 3. Tương tác và truy cập (Accessibility)

- Mọi nút điều khiển và vùng chọn của **14 vì sao** có kích thước tương tác tối thiểu **`44 × 44` CSS px**.
- Hover/focus tạo vầng sáng nhẹ cho vì sao; mobile không phụ thuộc trạng thái hover.
- Cung cấp lớp nút DOM truy cập tương đương cho **14 vì sao tương tác** (theo thứ tự ổn định từ `1` đến `14`), nhãn rõ ràng kèm trạng thái đọc, ví dụ:
  - Chưa mở: *“Mở lời nhắn từ vì sao số 3 — Chưa mở”*
  - Đã mở: *“Mở lại lời nhắn từ vì sao số 3 — Đã mở”*
- Hỗ trợ đầy đủ `Tab`, `Shift+Tab`, `Enter`, `Space`. Không đưa hạt tuyết hay sao trang trí nền vào vòng `Tab`.
- Hộp thoại lời nhắn và lời kết giữ vòng focus (`focus trap`); đóng bằng nút **“Đóng”** hoặc `Escape` trả focus về đúng phần tử đã mở trước đó (hoặc điều khiển khả dụng kế tiếp nếu không còn).
- Dùng vùng thông báo `aria-live="polite"` cho câu dẫn từng nhịp lên dây và cập nhật tiến độ `X/14` để trình đọc màn hình đọc đúng một lần.
- Tôn trọng `prefers-reduced-motion` và nút bật/tắt giảm chuyển động thủ công; tránh nhấp nháy gắt. Không tự đóng hộp thoại theo bộ đếm thời gian.

## 4. Nội dung giao diện chuẩn (`src/content/ui.vi.ts`)

- Home: **“Ngày 14/3”** · **“Ba nhịp lên dây, mười bốn vì sao hồi đáp.”** · **“Mở hộp nhạc 14/3”** · **“Đang chuẩn bị hộp nhạc…”**
- Cảnh 1: **“Lên dây cót (1/3)”** · **“Lên dây cót (2/3)”** · **“Lên dây cót (3/3)”** · **“Đang lên dây…”**
- Cảnh 2: **“Chạm vào từng vì sao trắng để mở lời hồi đáp”** · **“Đã mở: {count}/14”** · **“Đọc lại lời kết”** · **“Xem lại”**
- Hộp thoại & lỗi: **“Vì sao số {order}/14”** · **“Lời kết đêm 14/3”** · **“Đóng”** · **“Giảm chuyển động”** · **“Chưa thể tải khung cảnh”** · **“Chưa thể tải lời nhắn”** · **“Thử lại”**

## 5. Layout Home đã chọn — Hai cánh mở (`14 · 03`)

Home là bố cục toàn màn hình mô phỏng hai cánh cửa/nắp hộp nhạc trắng pha lê khép lại, không dùng layout chia chữ trái / cảnh 3D phải. Đường ghép nằm chính giữa; tiêu đề, lời dẫn và CTA nằm trên một lớp nội dung riêng căn giữa để đường ghép không cắt chữ.

- **Hai cánh:** Nền trắng ngọc chuyển sắc xanh đêm dịu (hoặc xanh đêm viền bạc pha lê tạo cảm giác hộp nhạc quý giá), họa tiết hoa văn tinh tế và dấu ấn `14 · 03` tiết chế để chữ nổi bật rõ ràng.
- **Trung tâm:** Tiêu đề đề xuất *“Ba nhịp lên dây, mười bốn vì sao hồi đáp.”*, lời dẫn ngắn về ngày Valentine Trắng 14/3 và nút **“Mở hộp nhạc 14/3”**.
- **Góc trên trái:** Tên/logo dự án nhỏ (`14 · 03`), không dùng thanh điều hướng lớn.
- **Góc dưới phải:** Nút bật/tắt **“Giảm chuyển động”**. *(Nút âm thanh chỉ bổ sung nếu sau này tích hợp âm thanh thực; hiện chưa đưa âm thanh vào phạm vi triển khai.)*
- **Sau khi nhấn CTA:** Lớp chữ trung tâm mờ đi, hai cánh trượt ngang ra trái/phải đồng bộ (1–1,5 giây) để hé lộ Cảnh 1 đã tải sẵn bên dưới. Kết thúc, gỡ lớp cửa khỏi tương tác và vòng Tab, chuyển focus tới **“Lên dây cót (1/3)”**.
- **Mobile & Giảm chuyển động:** Mobile vẫn mở ngang nhất quán, không tạo cuộn ngang, không yêu cầu vuốt kéo; nếu màn hình thấp hoặc zoom `200%`, cho phép lớp chữ cuộn dọc để không cắt CTA. Khi bật giảm chuyển động, bỏ trượt dài và chuyển mờ nhẹ sang Cảnh 1 nhưng vẫn giữ đúng thứ tự trạng thái.
- **Xem lại & Reload:** **“Xem lại”** ở Cảnh 2 trở về đầu Cảnh 1, không đóng/mở cửa Home lại. Reload trang mới quay về Home.
