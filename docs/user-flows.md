# Luồng trải nghiệm — Valentine Trắng 14/3

## 1. Luồng chính

1. **Mở trang (Home — Kính pha lê mờ):** Hiển thị lớp kính pha lê mờ có 4 góc pha lê cắt cạnh hình học, phía sau thấp thoáng chiếc Hộp Nhạc Pha Lê đóng nắp trên bàn gỗ tối vương cánh hoa trắng. Ở giữa có huy hiệu `14 · 03`, tiêu đề và nút **“Mở hộp nhạc 14/3”**. Tài nguyên Cảnh 1 được tải phía sau; khi chưa sẵn sàng, hiển thị trạng thái tải thật và chưa bật CTA.
2. **Mở lớp kính vào Cảnh 1:** Khi sẵn sàng, nhấn **“Mở hộp nhạc 14/3”** để vầng sáng ấm lan tỏa làm các mảng kính pha lê tán sắc và tan trong suốt dần ra ngoài, đồng thời camera tiến nhẹ vào chiếc Hộp Nhạc Pha Lê. Kết thúc hiệu ứng, gỡ lớp kính khỏi tương tác/vòng Tab và chuyển focus tới nút **“Lên dây cót (1/3)”**; chưa tự chạy nhịp 1.
3. **3 nhịp lên dây cót (Cảnh 1):**
   - Nhấn **“Lên dây cót (1/3)”** → khóa nút trong lúc hoạt cảnh chạy → chìa khóa xoay 1 vòng, nắp hé mở, hiện câu dẫn nhịp 1 và thả 4 vì sao đầu tiên → mở khóa nút thành **“Lên dây cót (2/3)”**.
   - Nhấn **“Lên dây cót (2/3)”** → khóa nút → chìa khóa xoay vòng 2, nắp mở hẳn, bông hồng pha lê xoay, hiện câu dẫn nhịp 2 và thả thêm 5 vì sao (tổng 9) → mở khóa nút thành **“Lên dây cót (3/3)”**.
   - Nhấn **“Lên dây cót (3/3)”** → khóa nút → hộp nhạc rực sáng cùng bụi pha lê và cánh hoa trắng, hiện câu dẫn nhịp 3 và thả 5 vì sao cuối cùng (đủ 14 sao).
4. **Chuyển cảnh tự động:** Kết thúc nhịp 3, camera tự lùi ra thu nhỏ hộp nhạc xuống bệ gỗ tối ở mép dưới và hướng lên bầu trời theo 14 vì sao. Tự chuyển sang Cảnh 2.
5. **Khám phá 14 vì sao (Cảnh 2):**
   - Bầu trời hiện chòm trái tim **14 vì sao trắng đối xứng** (`1 + 6 + 1 + 6`), hướng dẫn chọn sao và bộ đếm **`Đã mở: 0/14`**.
   - Nhấn/chạm vào một vì sao hoặc chọn qua bàn phím rồi `Enter`/`Space` → mở hộp thoại hiển thị **đúng lời nhắn gắn với ngôi sao đó**.
   - Nếu ngôi sao mở lần đầu, bộ đếm tăng thêm 1 (`X/14`) và ngôi sao chuyển sang trạng thái đã mở (sáng vàng champagne ấm, nối nét vàng chòm sao). Nếu mở lại sao đã đọc, bộ đếm giữ nguyên.
6. **Đóng hộp thoại lời nhắn:** Nhấn **“Đóng”** hoặc `Escape` để trở về bầu trời và trả focus về vì sao vừa chọn (hoặc điều khiển chọn sao khả dụng tiếp theo).
7. **Mở khóa Lời kết đặc biệt (14/14):**
   - Ngay khi người dùng đóng hộp thoại của vì sao thứ 14 vừa được mở lần đầu (`14/14`), chòm sao trái tim nối sáng vàng ấm trọn vẹn và mở hộp thoại **“Lời kết đêm 14/3”**.
   - Sau khi đóng hộp thoại lời kết, nút **“Đọc lại lời kết”** hiển thị ở Cảnh 2 để mở lại bất kỳ lúc nào.
8. **Xem lại:** Nhấn **“Xem lại”** để đóng mọi hộp thoại, đặt lại tiến độ (`0/3`, `0/14`, khóa lại lời kết) và đưa toàn bộ cảnh về đầu Cảnh 1 (không hiện lại lớp kính Home).

## 2. Khi đọc hộp thoại (Lời nhắn sao hoặc Lời kết)

- Chỉ mở một hộp thoại tại một thời điểm, giữ focus bên trong hộp thoại và khóa tương tác nền 3D.
- Nội dung giữ nguyên khi đang đọc, không tự đóng hoặc tự đổi theo thời gian.
- Đóng hộp thoại trước khi chọn vì sao khác; trả focus đúng về phần tử kích hoạt trước đó.

## 3. Xử lý gián đoạn và biên

| Tình huống | Hành vi |
| --- | --- |
| Tài nguyên 3D đang tải / lỗi | Hiện trạng thái tải thật hoặc báo lỗi kèm nút **“Thử lại”**, không mở lớp kính vào cảnh trống |
| Dữ liệu 14 lời nhắn lỗi / thiếu | Báo **“Chưa thể tải lời nhắn”** kèm **“Thử lại”**, không mở hộp thoại trống |
| Nhấn nhanh liên tiếp vào CTA / nút lên dây / vì sao | Khóa kích hoạt trùng ở cả UI lẫn controller; không chạy 2 nhịp chồng nhau |
| Mở lại vì sao đã mở trước đó | Hiển thị lại đúng lời nhắn của sao đó, không tăng bộ đếm quá 14 và không tự bật lại lời kết |
| Ẩn tab giữa lúc mở kính, lên dây hoặc chuyển cảnh | Tạm dừng vòng lặp/timeline; khi quay lại tiếp tục mượt từ điểm dừng, không nhảy cóc |
| Giảm chuyển động (`prefers-reduced-motion`) | Bỏ hiệu ứng tan kính tán sắc dài và chuyển camera dài, vẫn giữ đủ 3 nhịp lên dây → 14 vì sao → lời kết 14/14 |
| Resize / xoay màn hình | Cập nhật camera, bố cục chòm sao đối xứng và vùng chạm, giữ nguyên trạng thái tiến độ và hộp thoại đang mở |

Xem thêm [storyboard](scene-design.md) và [UI/UX](ui-ux-spec.md).
