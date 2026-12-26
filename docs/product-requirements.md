# Yêu cầu sản phẩm — Valentine Trắng 14/3 (Hộp Nhạc Pha Lê)

## 1. Mục tiêu và phạm vi

Trải nghiệm web 3D dành cho **Valentine Trắng (14/3)** gắn chặt ý nghĩa hai con số **3** và **14**:

- **Số 3:** **3 nhịp lên dây cót** cho chiếc hộp nhạc pha lê trắng (3 lớp cảm xúc hồi đáp sau Valentine Đỏ 14/2: *Nhớ 14/2* → *Thương 14/3* → *Hẹn mai sau*).
- **Số 14:** **14 vì sao trắng** bay lên từ hộp nhạc tạo thành chòm sao trên bầu trời đêm; mỗi vì sao mang **một lời nhắn hồi đáp riêng biệt**, có đếm tiến độ `0/14 → 14/14` và mở khóa **Lời kết đặc biệt đêm 14/3** khi chạm đủ cả 14 vì sao.

Đây là phạm vi hiện hành, thay thế hoàn toàn các định hướng photobooth và Trung thu trước đây. Tài liệu này là yêu cầu thiết kế, không xác nhận tính năng hoặc mã nguồn đã được triển khai.

## 2. Home — Hai cánh mở (`14 · 03`)

- Bố cục toàn màn hình dạng hai cánh cửa/nắp hộp nhạc trắng ngọc khép lại, dấu ấn `14 · 03`, tiêu đề/lời dẫn và nút CTA **“Mở hộp nhạc 14/3”** căn giữa trên lớp nội dung riêng.
- Logo/tên dự án nhỏ ở góc trên trái, nút giảm chuyển động ở góc dưới phải; không dùng bố cục chia chữ trái / mô hình phải.
- Tải tài nguyên bắt buộc của Cảnh 1 phía sau lớp cửa; chỉ bật CTA khi Cảnh 1 sẵn sàng.
- Nhấn CTA mở hai cánh sang hai bên để hé lộ Cảnh 1; mở cửa xong mới hiển thị và đưa focus vào điều khiển lên dây cót. Home là lớp mở đầu, không thay đổi nội dung hai cảnh chính.

## 3. Cảnh 1 — Hộp Nhạc Pha Lê & 3 Nhịp Lên Dây

- Khung cảnh đêm tuyết trắng lãng mạn: mặt bàn/bệ phủ sương tuyết nhẹ dưới ánh sáng ấm, ở trung tâm là **Chiếc Hộp Nhạc Pha Lê Trắng** chạm khắc họa tiết tinh tế cùng **chìa khóa lên dây cót** và biểu tượng pha lê (bông hồng trắng pha lê) bên trong.
- Người dùng tương tác qua **3 nhịp lên dây cót** nối tiếp:
  1. **Nhịp 1/3 (*Nhớ 14/2*):** Chìa khóa xoay 1 vòng, nắp hộp nhạc hé mở, ánh sáng vàng ấm bừng lên, hiện lời dẫn ngắn nhịp 1 và thả **4 vì sao trắng** đầu tiên bay lên.
  2. **Nhịp 2/3 (*Thương 14/3*):** Chìa khóa xoay vòng 2, nắp hộp nhạc mở rộng để lộ bông hồng pha lê trắng bắt đầu xoay dịu dàng, hiện lời dẫn ngắn nhịp 2 và thả thêm **5 vì sao trắng** (tổng 9 sao).
  3. **Nhịp 3/3 (*Hẹn mai sau*):** Chìa khóa xoay vòng 3, hộp nhạc rực sáng toàn bộ cùng làn bụi pha lê, hiện lời dẫn ngắn nhịp 3 và thả **5 vì sao trắng** cuối cùng (đủ **14 vì sao**).
- Hoàn tất nhịp 3 tự động chuyển sang giai đoạn chuyển cảnh lên Cảnh 2. Trong lúc một nhịp đang chạy hoạt cảnh, khóa nút lên dây để không chạy trùng.

## 4. Chuyển cảnh & Cảnh 2 — Chòm Sao 14 Lời Hồi Đáp

- **Chuyển cảnh liền mạch:** Camera lùi ra, thu nhỏ chiếc hộp nhạc pha lê xuống phía dưới khung hình, đồng thời hướng lên bầu trời theo làn 14 vì sao vừa bay lên. Giữ cùng một không gian 3D, không cắt sang cảnh rời rạc.
- **Cảnh 2 — Chòm sao 14 vì sao:**
  - Bầu trời đêm chiếm phần lớn khung hình; hộp nhạc vẫn xoay và phát sáng dịu ở mép dưới để giữ liên hệ không gian.
  - **14 vì sao trắng tương tác** (định danh cố định `star-01` đến `star-14`) xếp thành vòng cung/chòm sao dễ quan sát và dễ chọn; các hạt tuyết và sao rất xa chỉ mang tính trang trí.
  - Mỗi vì sao gắn cố định với **1 lời nhắn riêng** trong bộ 14 lời nhắn ngày 14/3.
  - Hiển thị tiến độ **`Đã mở: X/14`**. Vì sao chưa mở và vì sao đã mở có trạng thái thị giác phân biệt rõ ràng (sao đã mở sáng ấm và nối dần đường chòm sao).
  - Nhấn/chạm vào một vì sao mở hộp thoại đọc lời nhắn tương ứng. Có thể mở lại vì sao đã đọc bất kỳ lúc nào; mở lại cùng một sao **không tăng thêm tiến độ**.
  - Chỉ mở một hộp thoại mỗi lần; nội dung lời nhắn giữ nguyên khi đang đọc, không tự đóng theo bộ đếm thời gian.
- **Lời kết đặc biệt (14/14):**
  - Ngay sau khi người dùng mở đủ cả **14/14** vì sao và đóng hộp thoại của vì sao thứ 14 vừa mở lần đầu, chòm sao nối liền ánh sáng và mở hộp thoại **“Lời kết đêm 14/3”** (bức thư hồi đáp trọn vẹn).
  - Sau khi đã mở khóa lời kết, xuất hiện nút **“Đọc lại lời kết”** ở Cảnh 2 để xem lại bất kỳ lúc nào.

## 5. Quy ước tương tác đề xuất

Các chi tiết sau là mặc định để triển khai, có thể tinh chỉnh sau khi xem bản dựng:

- Nút Cảnh 1: **“Lên dây cót (1/3)”** → **“Lên dây cót (2/3)”** → **“Lên dây cót (3/3)”**.
- Cảnh 2 có hướng dẫn **“Chạm vào từng vì sao trắng để mở lời hồi đáp”** và nhãn tiến độ **“Đã mở: X/14”**.
- Hộp thoại lời nhắn và hộp thoại lời kết đều có nút **“Đóng”** và hỗ trợ phím `Escape`. Đóng hộp thoại trước khi chọn vì sao khác.
- Nút **“Xem lại”** đóng mọi hộp thoại, xóa tiến độ phiên hiện tại (`0/3`, `0/14`) và đặt lại đầu Cảnh 1 (không đóng/mở lại cửa Home; reload trang mới về Home).
- Hỗ trợ bàn phím, mobile và giảm chuyển động (`prefers-reduced-motion`); có thể giảm hạt tuyết/sao trang trí trên thiết bị yếu nhưng luôn giữ trọn vẹn **14 vì sao tương tác**.

## 6. Nghiệm thu

1. Home Hai cánh mở không mở vào cảnh rỗng, không chạy trùng khi nhấn nhanh, không lộ điều khiển cảnh dưới cửa đóng; bàn phím/mobile/giảm chuyển động tiếp cận được Cảnh 1.
2. Cảnh 1 thể hiện rõ Hộp Nhạc Pha Lê trắng, chìa khóa lên dây cót và hoạt cảnh đủ **3 nhịp** liên hoàn, thả đủ **14 vì sao** lên bầu trời.
3. Camera lùi ra thu nhỏ hộp nhạc và hướng lên liên tục trong cùng không gian 3D, mở ra chòm **14 vì sao trắng**.
4. Mỗi vì sao trong 14 sao hiển thị đúng lời nhắn riêng gắn với nó; mở lại cùng một sao không tăng bộ đếm; mở đủ `14/14` kích hoạt **Lời kết đêm 14/3** và bật nút **“Đọc lại lời kết”**.
5. Đóng, chọn lại, **“Xem lại”**, bàn phím, responsive và giảm chuyển động hoạt động theo [chiến lược kiểm thử](testing-strategy.md).

Chi tiết tại [bối cảnh và storyboard](scene-design.md), [luồng trải nghiệm](user-flows.md), [UI/UX](ui-ux-spec.md).
