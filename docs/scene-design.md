# Bối cảnh, Storyboard và Nội dung mẫu — Valentine Trắng 14/3

## 1. Định hướng hình ảnh (Đêm Xuân Tháng 3 & Kính Pha Lê)

Đêm **Valentine Trắng (14/3)** thanh khiết của đầu xuân tháng 3 — **không dùng tuyết rơi hay hoa băng mùa đông**:

- **Bảng màu chủ đạo:** Xanh đêm sâu (`midnight navy`, `#080D1C`) làm nền tạo chiều sâu, trắng ngọc trai (`pearl white`, `#F7F9FF`) và ánh bạc pha lê (`crystal silver`, `#D4DEF5`) cho kính pha lê, hộp nhạc và các vì sao chưa mở, vàng champagne ấm (`warm champagne`, `#F4D898`) cho ánh sáng trong hộp nhạc và các vì sao đã mở, điểm nhấn hồng phấn rất nhẹ (`soft blush`, `#F2CFD9`) ở cánh hoa trắng mùa xuân.
- **Chất liệu & không khí:** Pha lê cắt cạnh kim cương trong mờ bắt sáng, viền kim loại bạc-vàng cổ điển, mặt bàn gỗ tối bóng nhẹ phản chiếu ánh đèn ấm, bụi ánh sao pha lê lơ lửng chậm và vài cánh hoa trắng mùa xuân nhẹ bay trong đêm trong trẻo.

## 2. Mở đầu website — Home "Kính Pha Lê Mờ" (`14 · 03`)

Trước Cảnh 1 là lớp giao diện **Kính pha lê mờ**: toàn màn hình có **4 góc kính pha lê cắt cạnh hình học** tán sắc bạc – trắng ngọc, phía sau lớp kính mờ đã **thấp thoáng chiếc Hộp Nhạc Pha Lê đóng nắp** trên mặt bàn gỗ tối vương cánh hoa trắng. Huy hiệu `14 · 03`, tiêu đề, lời dẫn và nút **“Mở hộp nhạc 14/3”** căn giữa. Nhấn CTA tạo vầng sáng ấm lan tỏa làm tan dần lớp kính pha lê ra ngoài, đồng thời đưa camera tiến nhẹ vào Cảnh 1 sắc nét. Đây là lớp UI mở đầu, không tạo scene 3D riêng biệt. Chi tiết tại [UI/UX](ui-ux-spec.md).

## 3. Cảnh 1 — Hộp Nhạc Pha Lê & 3 Nhịp Lên Dây

| Lớp cảnh | Nội dung |
| --- | --- |
| Chủ thể | Hộp Nhạc Pha Lê trắng cắt cạnh kim cương, 4 chân chạm khắc bạc-vàng cổ điển, bảng mặt trước `14 · 03`, nắp bản lề vát cạnh mở được, chìa khóa lên dây màu vàng champagne bên hông phải, bông hồng pha lê trắng trên đế xoay ở tâm |
| Trung cảnh | Mặt bàn gỗ tối phản chiếu ánh vàng champagne ấm từ hộp nhạc, rải nhẹ bụi sao pha lê và vài cánh hoa trắng mùa xuân |
| Hậu cảnh | Bầu trời đêm xuân xanh sâu trong trẻo, bụi ánh sao lấp lánh chậm và 2–3 cánh hoa trắng bay nhẹ |

### Nhịp hoạt cảnh (3 nhịp lên dây — 4 + 5 + 5 = 14 vì sao)

| Nhịp | Tiêu đề ngắn | Chuyển động 3D | Câu dẫn hiển thị | Số sao bay lên |
| --- | --- | --- | --- | --- |
| Nhịp 1/3 | Nhớ 14/2 | Chìa khóa xoay 1 vòng, nắp hộp hé mở ~30°, ánh vàng champagne bật lên từ khe nắp | *"Từ ngày 14/2, điều ngọt ngào ấy vẫn luôn ở lại."* | 4 vì sao đầu tiên |
| Nhịp 2/3 | Thương 14/3 | Chìa khóa xoay vòng 2, nắp mở hẳn ~95°, bông hồng pha lê trắng nâng nhẹ và bắt đầu xoay | *"Hôm nay 14/3, gửi lại em lời hồi đáp dịu dàng nhất."* | +5 vì sao (tổng 9) |
| Nhịp 3/3 | Hẹn mai sau | Chìa khóa xoay vòng 3, hộp nhạc rực sáng cùng làn bụi pha lê và cánh hoa trắng nhẹ bay tỏa | *"Và cho những ngày sau này, mong ta luôn đi cùng nhau."* | +5 vì sao cuối (đủ 14) |

Thời lượng đề xuất để thử bản dựng: mỗi nhịp lên dây khoảng **2–2,5 giây** (có thể tinh chỉnh sau prototype). Hoàn tất nhịp 3 tự động chuyển sang chuyển cảnh.

## 4. Chuyển cảnh liền mạch

Camera lùi dần và nâng góc nhìn lên cao theo làn vì sao vừa bay ra khỏi hộp nhạc. Chiếc Hộp Nhạc Pha Lê và bệ gỗ tối thu nhỏ dần xuống mép dưới khung hình; giữ nguyên một không gian 3D thống nhất, không cắt cảnh đột ngột.

Thời lượng đề xuất để thử bản dựng: chuyển camera **3–4,5 giây**. Với chế độ giảm chuyển động (`prefers-reduced-motion`), dùng chuyển trạng thái nhẹ thay chuyển động camera dài.

## 5. Cảnh 2 — Chòm Sao Trái Tim 14 Vì Sao Đối Xứng & Lời Kết 14/14

- Bầu trời đêm xuân chiếm phần lớn khung hình; chiếc Hộp Nhạc Pha Lê vẫn sáng ấm và nhỏ gọn trên bệ gỗ tối ở mép dưới để giữ liên hệ với Cảnh 1.
- **Quy tắc hình học đối xứng gương tuyệt đối cho 14 vì sao (`star-01` đến `star-14`):**
  - **1 sao** đặt chính giữa hõm trên của trái tim (`x = 0`).
  - **1 sao** đặt chính giữa đỉnh nhọn dưới của trái tim (`x = 0`, thẳng hàng dọc với sao hõm trên).
  - **6 sao nhánh trái** và **6 sao nhánh phải** có tọa độ đối xứng gương hoàn hảo từng cặp `(±dx, y)` và khoảng cách đều nhau (`1 + 6 + 1 + 6 = 14`), không chồng lấn hộp thoại hay vùng chạm.
- **Trạng thái thị giác:**
  - *Chưa mở:* Trắng pha lê sáng dịu, nhấp nháy nhẹ theo chu kỳ chậm, nối bằng đường tơ bạc rất mảnh giúp hình trái tim luôn cân đối hài hòa.
  - *Đã mở:* Chuyển sang ánh vàng champagne ấm áp, nối nét sáng vàng liền mạch với các vì sao đã mở liền kề.
- **Kích hoạt Lời kết 14/14:** Khi vì sao thứ 14 được mở lần đầu và người dùng đóng hộp thoại của sao đó, toàn bộ 14 vì sao nối sáng vàng ấm trọn vẹn giữa những cánh hoa trắng bay nhẹ, đồng thời mở hộp thoại **“Lời kết đêm 14/3”**.

## 6. Bộ nội dung mẫu (3 nhịp, 14 lời nhắn vì sao & 1 lời kết)

Nội dung chuẩn khởi tạo nằm trong `src/content/messages.vi.ts`:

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

## 7. Tài nguyên 3D cần chuẩn bị (tách rời để hoạt cảnh mượt)

- **Tạo bằng Meshy Desktop / Blender (tách riêng từng file `.glb`):**
  1. `musicbox-base.glb`: Thân hộp nhạc pha lê rỗng (không nắp, không hoa, không chìa khóa, tấm plaque trước trống).
  2. `crystal-rose.glb`: Bông hồng pha lê trắng nhiều lớp cánh cân tâm trên đế xoay tròn viền vàng champagne.
  3. `windup-key.glb`: Chìa khóa lên dây cót cổ điển màu vàng champagne có trục thẳng.
  4. `musicbox-lid.glb` *(khuyến nghị / tùy chọn)*: Nắp pha lê vát cạnh có viền bạc-vàng (hoặc dựng bằng Three.js đo khít theo thân hộp).
  5. `white-star.glb` *(tùy chọn)*: 1 mẫu vì sao pha lê 5 cánh (hoặc dựng hình học cắt cạnh trong Three.js).
- **Dựng trực tiếp trong Three.js / CSS:** Texture chữ `14 · 03` dán tấm plaque, mặt bàn gỗ tối (`ENV_CrystalTable`), cánh hoa trắng mùa xuân (`InstancedMesh`), bụi sao pha lê, đường nối chòm sao và khung kính pha lê 4 góc màn Home.
