# Tiêu chuẩn hiệu năng — Valentine Trắng 14/3

## 1. Mục tiêu và đo lường

Ưu tiên hiệu ứng mở lớp kính pha lê mượt, hoạt cảnh 3 nhịp lên dây êm ái, chuyển camera liền mạch, chọn từng vì sao trong 14 vì sao phản hồi ngay và đọc hộp thoại ổn định trên mobile. Chưa có baseline đo thực tế nên chưa xem bất kỳ ngân sách hiệu năng nào là đã đạt. Khi có bản dựng, ghi rõ thiết bị/trình duyệt, viewport, DPR, preset chất lượng và số hạt trang trí để so sánh.

Các chỉ số cần đo:
- Thời gian tải tới lúc `homeReady` (Cảnh 1 sẵn sàng phía sau lớp kính pha lê).
- Tổng dung lượng tải ban đầu (JS + CSS + các file `.glb`/texture).
- Frame time `p50` / `p95`, số `draw calls`, tổng `triangles` và bộ nhớ GPU/JS.
- Mục tiêu thử nghiệm ban đầu: **≥ 30 fps** trên mobile tham chiếu và **60 fps** trên desktop tham chiếu (chốt chính thức sau prototype). Không lấy FPS trung bình làm bằng chứng duy nhất.

## 2. Tài nguyên 3D và vật liệu pha lê

- Tải trước tài nguyên bắt buộc của Hộp Nhạc Pha Lê và mẫu vì sao phía sau màn Home; không mở lớp kính vào khung cảnh rỗng hoặc đang giật khựng.
- `public/` chỉ chứa GLB/texture đã tối ưu (khuyến nghị texture 1K cho các model từ Meshy); không đưa `.blend`, ảnh tham chiếu `art/` hay bản staging `.qa/`.
- **Tái sử dụng tài nguyên:** 14 vì sao tương tác dùng chung 1 geometry gốc và chia sẻ vật liệu theo trạng thái (chưa mở / đã mở / đang focus); cánh hoa trắng mùa xuân và bụi sao nền dùng `InstancedMesh` hoặc `Points`.
- **Kiểm soát chi phí vật liệu pha lê & ánh sáng:** Giới hạn `devicePixelRatio` (trần `2` trên desktop, `1.5–2` trên mobile), hạn chế `transmission` đa lớp hoặc `bloom`/post-processing nặng trên máy yếu. Không tạo `PointLight` hay shadow map riêng cho từng vì sao trong 14 vì sao — dùng `emissive` và quầng sáng nhẹ (`sprite`/shader gọn).
- Nếu dùng nén GLB/texture (Draco/Meshopt/KTX2), phải xác nhận lợi ích thực tế, decoder tương thích trình duyệt mục tiêu và QA hình ảnh sau nén.

## 3. Vòng lặp render và tương tác

- Duy nhất một render loop; không cấp phát object, vector, geometry hay material mới trong mỗi frame.
- Không đẩy tọa độ từng frame của 14 vì sao vào React state; cập nhật trực tiếp transform DOM nhẹ (hoặc chỉ đồng bộ lại vị trí khi camera thay đổi / resize) để tránh re-render UI liên tục.
- Chỉ raycast/hit-test đúng nhóm **14 vì sao tương tác**, không raycast toàn scene hay cánh hoa/bụi sao trang trí.
- Tạm dừng render khi tab ẩn (`visibilitychange`), giới hạn `deltaSeconds ≤ 0.05s` sau khi resume.
- Thử lặp nhiều chu kỳ **3 nhịp → 14 sao → Lời kết → Xem lại** để đảm bảo không rò rỉ geometry, texture, timeline hay listener.

## 4. Giảm chất lượng thích ứng và nghiệm thu

- Preset chất lượng thấp ưu tiên cắt giảm: mật độ bụi sao pha lê, số cánh hoa trắng bay, độ phân giải shadow/reflection và hiệu ứng hậu kỳ — **tuyệt đối không** giảm số lượng **14 vì sao tương tác** hay phá vỡ hình trái tim đối xứng.
- Đo trước và sau mỗi thay đổi lớn trên cùng điều kiện; ghi rõ giới hạn còn lại.
- Chế độ giảm chuyển động (`prefers-reduced-motion`) là lựa chọn trợ năng độc lập, không đánh đồng với preset hiệu năng thấp.
