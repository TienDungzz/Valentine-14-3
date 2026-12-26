# Bối cảnh, Storyboard và Nội dung mẫu — Valentine Trắng 14/3

## 1. Định hướng hình ảnh

Đêm **Valentine Trắng (14/3)** thanh khiết, ấm áp và lãng mạn:

- **Bảng màu chủ đạo:** Xanh đêm sâu (`midnight navy`) làm nền tạo chiều sâu, trắng ngọc trai (`pearl white`) và ánh bạc pha lê cho hộp nhạc cùng 14 vì sao, vàng champagne ấm (`warm champagne`) cho ánh sáng bên trong hộp nhạc và các ngôi sao đã mở, điểm nhấn hồng phấn rất nhẹ (`soft blush`).
- **Chất liệu & không khí:** Pha lê trong mờ bắt sáng, viền kim loại bạc/vàng mảnh, sương tuyết trắng rơi chậm trên nền trời đêm, mang cảm giác trang nhã của một món quà hồi đáp 14/3.

## 2. Mở đầu website — Home "Hai cánh mở" (`14 · 03`)

Trước Cảnh 1 là lớp giao diện **Hai cánh mở**: hai cánh cửa/nắp hộp nhạc trắng ngọc khép kín có họa tiết pha lê mảnh và dấu ấn `14 · 03`, tiêu đề và nút **“Mở hộp nhạc 14/3”** căn giữa. Nhấn CTA làm hai cánh trượt mở ngang sang hai bên, để lộ Cảnh 1 đã tải sẵn bên dưới. Đây là lớp UI mở đầu, không bổ sung cảnh 3D riêng biệt. Chi tiết tại [UI/UX](ui-ux-spec.md).

## 3. Cảnh 1 — Hộp Nhạc Pha Lê & 3 Nhịp Lên Dây

| Lớp cảnh | Nội dung |
| --- | --- |
| Chủ thể | Hộp Nhạc Pha Lê trắng chạm khắc tinh tế, nắp bản lề mở được, chìa khóa lên dây cót bên hông, bông hồng pha lê trắng ở tâm |
| Trung cảnh | Mặt bàn/bệ phủ lớp tuyết mỏng và các hạt sáng phản chiếu ánh vàng ấm từ hộp nhạc |
| Hậu cảnh | Bầu trời đêm xanh sâu, làn tuyết trắng rơi chậm và ánh sao mờ xa |

### Nhịp hoạt cảnh (3 nhịp lên dây — 4 + 5 + 5 = 14 vì sao)

| Nhịp | Tiêu đề ngắn | Chuyển động 3D | Câu dẫn hiển thị | Số sao bay lên |
| --- | --- | --- | --- | --- |
| Nhịp 1/3 | Nhớ 14/2 | Chìa khóa xoay 1 vòng, nắp hộp hé mở ~30°, ánh vàng ấm bật lên từ khe nắp | *"Từ ngày 14/2, điều ngọt ngào ấy vẫn luôn ở lại."* | 4 vì sao đầu tiên |
| Nhịp 2/3 | Thương 14/3 | Chìa khóa xoay vòng 2, nắp mở hẳn ~95°, bông hồng pha lê trắng nâng nhẹ và bắt đầu xoay | *"Hôm nay 14/3, gửi lại em lời hồi đáp dịu dàng nhất."* | +5 vì sao (tổng 9) |
| Nhịp 3/3 | Hẹn mai sau | Chìa khóa xoay vòng 3, hộp nhạc rực sáng cùng làn bụi pha lê tỏa vòng, bông hồng xoay đều | *"Và cho những ngày sau này, mong ta luôn đi cùng nhau."* | +5 vì sao cuối (đủ 14) |

Thời lượng đề xuất để thử bản dựng: mỗi nhịp lên dây khoảng **2–2,5 giây** (có thể tinh chỉnh sau prototype). Hoàn tất nhịp 3 tự động chuyển sang chuyển cảnh.

## 4. Chuyển cảnh liền mạch

Camera lùi dần và nâng góc nhìn lên cao theo làn vì sao vừa bay ra khỏi hộp nhạc. Chiếc hộp nhạc pha lê và mặt bàn tuyết thu nhỏ dần xuống mép dưới khung hình; giữ nguyên một không gian 3D thống nhất, không cắt cảnh đột ngột.

Thời lượng đề xuất để thử bản dựng: chuyển camera **3–4,5 giây**. Với chế độ giảm chuyển động (`prefers-reduced-motion`), dùng chuyển trạng thái nhẹ (fade/bước nhảy êm) thay chuyển động camera dài.

## 5. Cảnh 2 — Chòm Sao 14 Lời Hồi Đáp & Lời Kết 14/14

- Bầu trời đêm chiếm phần lớn khung hình; hộp nhạc pha lê vẫn nhỏ và xoay sáng ấm ở mép dưới để giữ liên hệ với Cảnh 1.
- **14 vì sao trắng** (`star-01` đến `star-14`) xếp thành bố cục chòm sao cân đối (vòng cung / trái tim thanh thoát), dao động lơ lửng rất nhẹ để dễ nhấn trên cả desktop và mobile.
- **Trạng thái thị giác:**
  - *Chưa mở:* Trắng pha lê sáng dịu, nhấp nháy nhẹ theo chu kỳ chậm.
  - *Đã mở:* Chuyển sang ánh vàng champagne ấm áp, nối dần đường tơ sáng mảnh với các vì sao đã mở liền kề.
- **Kích hoạt Lời kết 14/14:** Khi vì sao thứ 14 được mở lần đầu và người dùng đóng hộp thoại của sao đó, toàn bộ đường nối 14 vì sao bừng sáng liền mạch tạo thành vầng chòm sao hoàn chỉnh, đồng thời mở hộp thoại **“Lời kết đêm 14/3”**.

## 6. Bộ nội dung mẫu (3 nhịp, 14 lời nhắn vì sao & 1 lời kết)

Đây là bộ nội dung khởi tạo, có thể biên tập thêm trong `src/content/messages.vi.ts`:

### 14 lời nhắn tương ứng 14 vì sao

1. **Sao 01 — Khởi đầu:** Cảm ơn vì đã xuất hiện và làm những ngày bình thường của mình trở nên đáng nhớ hơn.
2. **Sao 02 — Ngày 14/2:** Ký ức ngày 14/2 vẫn còn vẹn nguyên, và hôm nay là lúc mình gửi lại câu trả lời thật lòng nhất.
3. **Sao 03 — Nụ cười:** Giữa rất nhiều điều vội vã ngoài kia, nụ cười của bạn luôn là nơi mình thấy bình yên nhất.
4. **Sao 04 — Dịu dàng:** Chúc bạn một ngày 14/3 thật dịu dàng, ngọt ngào như vị kẹo trắng đầu mùa.
5. **Sao 05 — Lắng nghe:** Cảm ơn vì đã luôn kiên nhẫn lắng nghe cả những câu chuyện dài lẫn những lúc mình im lặng.
6. **Sao 06 — Ánh sáng:** Bạn giống như một vì sao trắng rất trong — không cần ồn ào nhưng luôn đủ làm sáng cả bầu trời.
7. **Sao 07 — Bình yên:** Chỉ cần biết có bạn ở cạnh, những ngày mỏi mệt bỗng nhẹ đi một nửa.
8. **Sao 08 — Điều nhỏ bé:** Mình thích cách tụi mình nhớ những chi tiết rất nhỏ của nhau, vì đó là nơi yêu thương ở lại lâu nhất.
9. **Sao 09 — Trân trọng:** Không chỉ riêng 14/3, mong mỗi ngày của bạn đều được đối xử thật ấm áp và tử tế.
10. **Sao 10 — Niềm vui:** Mong mọi điều bạn đang ấp ủ sẽ dần nở hoa, nhẹ nhàng và trọn vẹn đúng như bạn mong đợi.
11. **Sao 11 — Đồng hành:** Dù phía trước có nắng đẹp hay gió lạnh, mình vẫn muốn là người đi cạnh bạn thêm thật nhiều chặng đường.
12. **Sao 12 — Lời cảm ơn:** Cảm ơn vì đã tin tưởng, đã ở lại và đã chọn sẻ chia thời gian quý giá của bạn với mình.
13. **Sao 13 — Gần hơn một chút:** Nếu mỗi nhịp lên dây là một lần muốn đến gần hơn, thì mình đã nghĩ đến bạn nhiều hơn cả 14 vì sao này.
14. **Sao 14 — Lời hồi đáp:** Hôm nay là 14/3 — câu trả lời của mình rất đơn giản: cảm ơn vì đã thương, và mình cũng thương bạn rất nhiều.

### Lời kết đặc biệt (mở khóa khi đủ 14/14)

- **Tiêu đề:** *Lời kết đêm 14/3*
- **Nội dung:**
  > *Ba nhịp lên dây để mở chiếc hộp nhạc, mười bốn vì sao trắng để gói trọn những điều muốn nói.*
  >
  > *Valentine Trắng vốn là ngày của lời hồi đáp. Mình không hứa những điều quá lớn lao, chỉ mong ở mỗi mùa đi qua, tụi mình vẫn luôn có lý do để mỉm cười khi nghĩ về nhau.*
  >
  > *Chúc bạn một ngày 14/3 thật ấm áp và thật hạnh phúc.*
- **Chữ ký:** *— Gửi riêng cho bạn, đêm 14/3.*

## 7. Tài nguyên 3D cần chuẩn bị

- **Hộp Nhạc Pha Lê (`PROP_MusicBox`):** Thân hộp, nắp bản lề tách rời để xoay mở mượt, chi tiết trang trí `14 · 03`.
- **Chìa khóa lên dây (`PROP_WindupKey`):** Tách rời với tâm xoay đúng trục để xoay đồng bộ theo 3 nhịp.
- **Biểu tượng trung tâm (`PROP_Centerpiece`):** Bông hồng pha lê trắng xoay trên đế bên trong hộp nhạc.
- **Vì sao trắng (`PROP_WhiteStar`):** Mẫu vì sao pha lê gọn nhẹ, dùng chung geometry cho 14 vì sao tương tác.
- **Bối cảnh nền (`ENV_WinterTable`):** Bệ tuyết/bàn gỗ phủ sương nhẹ, hạt tuyết rơi, ánh sáng ấm và bầu trời đêm.

Đây là yêu cầu dựng cảnh, không xác nhận tài nguyên hoặc animation đã tồn tại.
