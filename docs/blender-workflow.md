# Quy trình dựng mô hình 3D bằng Blender MCP — Valentine Trắng 14/3

## 1. Vai trò và trạng thái

Dự án có thể dùng Blender MCP (hoặc quy trình dựng 3D offline tương đương) để dựng/chỉnh mô hình Hộp Nhạc Pha Lê, chìa khóa lên dây, bông hồng pha lê, mẫu vì sao trắng và xuất GLB. MCP chỉ là công cụ trong quá trình sản xuất tài nguyên, **không** phải dependency của website lúc chạy.

Trước mỗi phiên dựng bằng Blender MCP, phải kiểm tra kết nối thực tế; không giả định Blender đang mở hay asset đã được dựng chỉ vì có mặt trong tài liệu.

## 2. Bắt đầu phiên dựng

1. Kiểm tra kết nối addon/MCP và phiên bản Blender đang chạy.
2. Đọc thông tin scene hiện tại (file, object, collection, camera, đơn vị); không giả định scene trống.
3. Xác định collection và đường dẫn lưu nguồn trong `art/`; sao lưu bản nguồn trước thay đổi lớn.
4. Thực thi script `bpy` theo từng tác vụ có kiểm soát và kiểm tra hình ảnh preview từ nhiều góc máy sau mỗi thay đổi.
5. Nếu kết nối chưa sẵn sàng, ghi rõ bước chưa thực hiện; có thể chuẩn bị script/hình học prototype trên Three.js trước nhưng không báo đã kiểm chứng trong Blender.

## 3. Phân chia mô hình và hợp đồng đặt tên

| Collection nguồn | Nội dung | Node/Pivot hợp đồng | Đích xuất |
| --- | --- | --- | --- |
| `PROP_MusicBox` | Thân hộp nhạc pha lê, viền bạc/vàng, nắp bản lề, hoa văn `14 · 03` | `musicbox_base`, `musicbox_lid` (pivot đúng cạnh bản lề) | `public/models/music-box/` |
| `PROP_WindupKey` | Chìa khóa lên dây cót bên hông hộp nhạc | `windup_key` (pivot đúng trục xoay) | `public/models/music-box/` |
| `PROP_Centerpiece` | Bông hồng pha lê trắng trên đế xoay ở tâm hộp nhạc | `centerpiece_pivot`, `crystal_rose` | `public/models/music-box/` |
| `PROP_WhiteStar` | Một mẫu vì sao pha lê trắng tối ưu dùng chung cho 14 vì sao | `white_star` (tâm hình học chuẩn) | `public/models/props/` |
| `ENV_WinterTable` | Mặt bàn/bệ tuyết nhẹ và chi tiết nền đặt hộp nhạc | `winter_surface` | `public/models/environment/` |
| `REF_Cameras` | Camera tham khảo Cảnh 1 & Cảnh 2 (desktop/mobile) | Không xuất vào GLB runtime | Lưu trong `art/scenes/` |

- Cố định tên node/pivot hợp đồng trước khi code runtime tham chiếu.
- Dùng **1 mẫu `PROP_WhiteStar` duy nhất** rồi tái sử dụng geometry cho 14 vì sao trong runtime thay vì xuất 14 mesh trùng lặp.
- Home **Hai cánh mở** dùng DOM/CSS + SVG, không cần dựng model Blender riêng.

## 4. Đơn vị, pivot và vật liệu pha lê

- Đơn vị nguồn là mét (`unit scale = 1`). Để glTF exporter tự chuyển hệ trục sang Y-up; kiểm tra hướng và tỷ lệ trực tiếp trong Three.js, không đổi trục hai lần.
- **Pivot bắt buộc chính xác:**
  - `musicbox_lid`: đặt tại trục bản lề sau để xoay mở mượt từ `0°` → `30°` (nhịp 1) → `95°` (nhịp 2 & 3) mà không bị xuyên thân hộp.
  - `windup_key`: đặt đúng tâm trục cắm vào hông hộp nhạc để xoay tròn đúng 3 vòng theo 3 nhịp.
  - `centerpiece_pivot`: đặt tại tâm đáy bông hồng pha lê để xoay đều tại chỗ.
- **Vật liệu PBR & pha lê:** Kiểm tra bounding box, normal, UV và độ trong mờ (`transmission` / `roughness` / `metalness` / `emissive`). Tránh vật liệu procedural phức tạp không xuất được sang glTF; nếu dùng hiệu ứng khúc xạ/pha lê nặng, kiểm chứng thực tế trên mobile GPU trước khi chốt.
- Tìm shader node theo `type` trong script `bpy`, không dựa tên hiển thị có thể bị bản địa hóa.

## 5. Lựa chọn nguồn asset

- Ưu tiên dựng sạch bằng `bpy` (hoặc kết hợp hình học procedural Three.js ở giai đoạn prototype) để kiểm soát chặt số tam giác, topology và pivot của hộp nhạc, chìa khóa, bông hồng và vì sao.
- Nếu sử dụng dịch vụ tạo 3D ngoài (như Meshy) hoặc thư viện asset cho từng chi tiết riêng lẻ (ví dụ bông hồng pha lê hay họa tiết trang trí), luôn ghi nguồn/giấy phép, kiểm tra kỹ scale, topology, UV, pivot và QA trước khi đưa vào `public/`. Không dùng một yêu cầu tạo 3D để dựng cả cảnh tổng thể.

## 6. Xuất và kiểm chứng (Staging → Runtime)

1. Lưu file `.blend` và texture gốc trong `art/` theo nhóm; lưu script dựng lại trong `scripts/blender/`.
2. Chọn đúng collection/object cần xuất; không kèm camera, đèn mặc định hay object ẩn ngoài hợp đồng.
3. Xuất GLB thử vào `.qa/`, mở kiểm tra trực tiếp bằng loader Three.js dự kiến: xác nhận kích thước, pivot bản lề nắp, trục xoay chìa khóa, normal, vật liệu pha lê và màu sắc dưới ánh sáng đêm.
4. Tối ưu mesh/texture; chỉ bật nén Meshopt/Draco/KTX2 khi loader web đã cấu hình decoder tương ứng và đã QA sau nén.
5. Chuyển bản đạt chuẩn vào `public/models/`, cập nhật `public/assets-manifest.json` và ghi rõ giấy phép. Không ghi đè file master bằng bản nén runtime.
6. Kiểm tra trọn luồng trên cả desktop và mobile; ảnh render trong Blender không thay thế kiểm chứng trên trình duyệt thực tế.
