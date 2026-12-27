# Yêu cầu sản phẩm — Valentine Trắng 14/3 (Hộp Nhạc Pha Lê)

## 1. Mục tiêu và phạm vi

Trải nghiệm web 3D dành cho **Valentine Trắng (14/3)** mang không khí **đêm xuân tháng 3** thanh khiết (không dùng bối cảnh tuyết/băng mùa đông) và gắn chặt ý nghĩa hai con số **3** và **14**:

- **Số 3:** **3 nhịp lên dây cót** cho chiếc Hộp Nhạc Pha Lê trắng (3 lớp cảm xúc hồi đáp sau Valentine Đỏ 14/2: *Nhớ 14/2* → *Thương 14/3* → *Hẹn mai sau*).
- **Số 14:** **14 vì sao trắng** bay lên từ hộp nhạc tạo thành chòm sao hình trái tim đối xứng trên bầu trời đêm xuân; mỗi vì sao mang **một lời nhắn hồi đáp riêng biệt**, có đếm tiến độ `0/14 → 14/14` và mở khóa **Lời kết đặc biệt đêm 14/3** khi chạm đủ cả 14 vì sao.

Đây là phạm vi hiện hành, thay thế hoàn toàn các định hướng photobooth, Trung thu và phương án cửa mở cũ. Tài liệu này là yêu cầu thiết kế; tiến độ thực hiện thực tế theo dõi tại [kế hoạch triển khai](implementation-plan.md).

## 2. Home — Kính pha lê mờ (`14 · 03`)

- Bố cục toàn màn hình dạng **lớp kính pha lê mờ** có **4 góc kính pha lê cắt cạnh hình học** phản quang bạc – trắng ngọc; không dùng hai cánh cửa khép và không dùng bố cục chia chữ trái / mô hình phải.
- Phía sau lớp kính mờ đã **thấp thoáng chiếc Hộp Nhạc Pha Lê đóng nắp** đặt trên bàn gỗ tối vương cánh hoa trắng mùa xuân và bụi sao pha lê.
- Trung tâm gồm huy hiệu tròn bạc `14 · 03`, nhãn nhỏ `"VALENTINE TRẮNG — 14/3"`, tiêu đề, lời dẫn ngắn và nút CTA **“Mở hộp nhạc 14/3”**.
- Logo nhỏ `14 · 03` ở góc trên trái; nút **“Giảm chuyển động”** ở góc dưới phải.
- Tải tài nguyên bắt buộc của Cảnh 1 phía sau lớp kính; chỉ bật CTA khi Cảnh 1 sẵn sàng.
- Nhấn CTA làm vầng sáng ấm lan tỏa từ tâm khiến các mảng kính pha lê lóe tán sắc rồi **tan trong suốt dần ra ngoài**, hé lộ Cảnh 1 sắc nét; sau đó mới hiển thị và đưa focus vào điều khiển lên dây cót. Home là lớp mở đầu, không thay đổi nội dung hai cảnh chính.

## 3. Cảnh 1 — Hộp Nhạc Pha Lê & 3 Nhịp Lên Dây

- Khung cảnh **đêm xuân tháng 3**: mặt bàn gỗ tối bóng nhẹ phản chiếu ánh vàng champagne ấm từ chiếc hộp nhạc, vương vài cánh hoa trắng mùa xuân và bụi sao pha lê lấp lánh trên nền trời xanh đêm sâu.
- Ở trung tâm là **Chiếc Hộp Nhạc Pha Lê cắt cạnh** (đồng bộ 1 mẫu duy nhất giữa Desktop và Mobile): thân pha lê cắt cạnh kim cương, 4 chân chạm khắc kim loại bạc-vàng cổ điển, bảng mặt trước hiển thị `14 · 03`, chìa khóa vàng champagne bên hông phải, nắp bản lề vát cạnh và bông hồng pha lê trắng trên đế xoay bên trong.
- Người dùng tương tác qua **3 nhịp lên dây cót** nối tiếp:
  1. **Nhịp 1/3 (*Nhớ 14/2*):** Chìa khóa xoay 1 vòng, nắp hộp hé mở (~30°), ánh sáng vàng champagne bật lên, hiện lời dẫn ngắn nhịp 1 và thả **4 vì sao trắng** đầu tiên bay lên.
  2. **Nhịp 2/3 (*Thương 14/3*):** Chìa khóa xoay vòng 2, nắp hộp mở rộng (~95°) để lộ bông hồng pha lê trắng bắt đầu xoay dịu dàng, hiện lời dẫn ngắn nhịp 2 và thả thêm **5 vì sao trắng** (tổng 9 sao).
  3. **Nhịp 3/3 (*Hẹn mai sau*):** Chìa khóa xoay vòng 3, hộp nhạc rực sáng toàn bộ cùng làn bụi pha lê và cánh hoa trắng bay nhẹ, hiện lời dẫn ngắn nhịp 3 và thả **5 vì sao trắng** cuối cùng (đủ **14 vì sao**).
- Hoàn tất nhịp 3 tự động chuyển sang giai đoạn chuyển cảnh lên Cảnh 2. Trong lúc một nhịp đang chạy hoạt cảnh, khóa nút lên dây để không chạy trùng.

## 4. Chuyển cảnh & Cảnh 2 — Chòm Sao Trái Tim 14 Lời Hồi Đáp

- **Chuyển cảnh liền mạch:** Camera lùi ra, thu nhỏ chiếc Hộp Nhạc Pha Lê xuống bệ gỗ tối ở mép dưới khung hình, đồng thời hướng lên bầu trời theo làn 14 vì sao vừa bay lên. Giữ cùng một không gian 3D, không cắt sang cảnh rời rạc.
- **Cảnh 2 — Chòm sao 14 vì sao đối xứng:**
  - Bầu trời đêm xuân chiếm phần lớn khung hình; hộp nhạc vẫn xoay và phát sáng ấm trên bệ gỗ tối ở mép dưới để giữ liên hệ không gian.
  - **14 vì sao pha lê tương tác** (`star-01` đến `star-14`) xếp thành **hình trái tim đối xứng gương tuyệt đối**: **1 sao chính giữa hõm trên + 1 sao chính giữa đỉnh dưới + 6 sao nhánh trái đối xứng từng cặp với 6 sao nhánh phải (`1 + 6 + 1 + 6 = 14`)**. Các hạt bụi sao và cánh hoa rất xa chỉ mang tính trang trí.
  - Mỗi vì sao gắn cố định với **1 lời nhắn riêng** trong bộ 14 lời nhắn ngày 14/3.
  - Hiển thị tiến độ **`Đã mở: X/14`**. Vì sao chưa mở sáng trắng ngọc nối nét bạc mảnh; vì sao đã mở sáng vàng champagne ấm và nối nét sáng vàng liền mạch.
  - Nhấn/chạm vào một vì sao mở hộp thoại đọc lời nhắn tương ứng. Có thể mở lại vì sao đã đọc bất kỳ lúc nào; mở lại cùng một sao **không tăng thêm tiến độ**.
  - Chỉ mở một hộp thoại mỗi lần; nội dung giữ nguyên khi đang đọc, không tự đóng theo bộ đếm thời gian.
- **Lời kết đặc biệt (14/14):**
  - Ngay sau khi người dùng mở đủ cả **14/14** vì sao và đóng hộp thoại của vì sao thứ 14 vừa mở lần đầu, toàn bộ chòm sao trái tim bừng sáng vàng ấm và mở hộp thoại **“Lời kết đêm 14/3”** (bức thư hồi đáp trọn vẹn).
  - Sau khi đã mở khóa lời kết, xuất hiện nút **“Đọc lại lời kết”** ở Cảnh 2 để xem lại bất kỳ lúc nào.

## 5. Quy ước tương tác đề xuất

- Nút Cảnh 1: **“Lên dây cót (1/3)”** → **“Lên dây cót (2/3)”** → **“Lên dây cót (3/3)”**.
- Cảnh 2 có hướng dẫn **“Chạm vào từng vì sao trắng để mở lời hồi đáp”** và nhãn tiến độ **“Đã mở: X/14”**.
- Hộp thoại lời nhắn và hộp thoại lời kết đều có nút **“Đóng”** và hỗ trợ phím `Escape`. Đóng hộp thoại trước khi chọn vì sao khác.
- Nút **“Xem lại”** đóng mọi hộp thoại, xóa tiến độ phiên hiện tại (`0/3`, `0/14`) và đặt lại đầu Cảnh 1 (không hiện lại lớp kính Home; reload trang mới về Home).
- Hỗ trợ bàn phím, mobile và giảm chuyển động (`prefers-reduced-motion`); có thể giảm bụi sao/cánh hoa trang trí trên thiết bị yếu nhưng luôn giữ trọn vẹn **14 vì sao tương tác**.

## 6. Nghiệm thu

1. Home **Kính pha lê mờ** không lộ điều khiển cảnh khi chưa mở, không mở vào cảnh rỗng, không chạy trùng khi nhấn nhanh; bàn phím/mobile/giảm chuyển động tiếp cận được Cảnh 1.
2. Cảnh 1 thể hiện đúng 1 mẫu Hộp Nhạc Pha Lê đồng bộ Desktop/Mobile trong bối cảnh đêm xuân tháng 3 (không tuyết/băng mùa đông) với đủ **3 nhịp** lên dây thả **14 vì sao**.
3. Camera lùi ra thu nhỏ hộp nhạc xuống bệ gỗ tối và hướng lên liên tục trong cùng không gian 3D, mở ra chòm trái tim **14 vì sao đối xứng gương (`1 + 6 + 1 + 6`)**.
4. Mỗi vì sao trong 14 sao hiển thị đúng lời nhắn riêng gắn với nó; mở lại cùng một sao không tăng bộ đếm; mở đủ `14/14` kích hoạt **Lời kết đêm 14/3** và bật nút **“Đọc lại lời kết”**.
5. Đóng, chọn lại, **“Xem lại”**, bàn phím, responsive và giảm chuyển động hoạt động theo [chiến lược kiểm thử](testing-strategy.md).

Chi tiết tại [bối cảnh và storyboard](scene-design.md), [luồng trải nghiệm](user-flows.md), [UI/UX](ui-ux-spec.md).
