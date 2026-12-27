# Quy trình dựng và tích hợp mô hình 3D (Meshy & Blender) — Valentine Trắng 14/3

## 1. Vai trò và nguyên tắc tách bộ phận

Dự án sử dụng quy trình kết hợp **Meshy Desktop** (tạo các chi tiết chạm khắc/điêu khắc tinh xảo), **Blender** *(tùy chọn khi cần chỉnh pivot/remesh/làm sạch mesh)* và **Three.js** *(dựng mặt bàn đêm xuân, dán chữ `14 · 03`, tinh chỉnh vật liệu pha lê, cánh hoa trắng mùa xuân và bụi sao)*.

> **Nguyên tắc vàng:** **KHÔNG tạo gộp nguyên chiếc hộp nhạc đang mở kèm bông hồng và chìa khóa trong 1 file `.glb` duy nhất.** Phải tạo **tách rời từng bộ phận** để runtime web điều khiển độc lập được trục xoay chìa khóa (3 vòng), bản lề mở nắp (`0° → 30° → 95°`) và tốc độ xoay của bông hồng pha lê.

Công cụ Meshy/Blender chỉ phục vụ giai đoạn sản xuất tài nguyên; website runtime chỉ tải các file `.glb` đã qua kiểm chứng trong `public/models/`.

## 2. Danh sách mô hình tách rời và hợp đồng đặt tên

| # | Tên file `.glb` | Thành phần & yêu cầu hình học | Mục tiêu đa giác (Smart Topology / Quad) | Nguồn tạo khuyến nghị | Đích runtime |
| --- | --- | --- | --- | --- | --- |
| 1 | `musicbox-base.glb` | Thân hộp chữ nhật pha lê cắt cạnh kim cương, lòng trong rỗng, 4 chân chạm khắc bạc-vàng, tấm plaque trước **phẳng trống** (không in chữ `14 · 03` bằng AI) | `8k – 15k` faces | **Meshy Desktop** *(bắt buộc #1)* | `public/models/music-box/` |
| 2 | `crystal-rose.glb` | Bông hồng pha lê trắng nhiều lớp cánh, cuống thẳng đứng cân chính tâm trên đế xoay tròn nhỏ viền vàng champagne | `8k – 15k` faces | **Meshy Desktop** *(bắt buộc #2)* | `public/models/music-box/` |
| 3 | `windup-key.glb` | Chìa khóa lên dây cót cổ điển màu vàng champagne, tay vặn đối xứng, trục cắm thẳng dọc một trục | `2k – 5k` faces | **Meshy Desktop** *(bắt buộc #3)* | `public/models/music-box/` |
| 4 | `musicbox-lid.glb` | Nắp pha lê vát cạnh chữ nhật có viền bạc-vàng và khóa cài nhỏ phía trước | `3k – 6k` faces | **Meshy Desktop** *(khuyến nghị)* hoặc **Three.js** đo khít 100% theo `musicbox-base.glb` | `public/models/music-box/` |
| 5 | `white-star.glb` | 1 mẫu vì sao pha lê 5 cánh cắt cạnh dùng chung cho cả **14 vì sao** | `500 – 1.5k` faces | *Tùy chọn* (có thể dựng hình học 5 cánh cắt cạnh trực tiếp bằng Three.js siêu nhẹ) | `public/models/props/` |

### Thành phần KHÔNG cần tạo bằng Meshy (dựng trực tiếp bằng Three.js / CSS-SVG)

- **Chữ khắc `14 · 03`:** Vẽ texture sắc nét ở runtime dán khít lên tấm plaque trước của `musicbox-base.glb`.
- **Mặt bàn gỗ tối phản chiếu (`ENV_CrystalTable`) & bệ gỗ Cảnh 2:** Dựng bằng Three.js + PBR material để dễ căn góc máy responsive trên Desktop & Mobile (không dùng tuyết).
- **Cánh hoa trắng mùa xuân & bụi ánh sao pha lê:** Dựng bằng `InstancedMesh` / `Points` nhẹ và giảm mật độ tự động trên máy yếu.
- **Đường nối chòm sao 14 vì sao & khung Kính Pha Lê Home:** Dựng động bằng Three.js và CSS/SVG.

## 3. Tiêu chuẩn xuất từ Meshy Desktop / Blender

- **Định dạng:** `.glb` kèm PBR textures nhúng sẵn.
- **Độ phân giải texture:** **1024 × 1024 (1K)** để cân bằng độ nét và tốc độ tải trên mobile (tránh xuất 4K gây nặng bộ nhớ).
- **Đơn vị & hướng trục:** Hệ mét (`unit scale = 1`), chuẩn glTF `Y-up`. Không lật trục hai lần khi đưa vào Three.js.
- **Pivot & căn chỉnh:**
  - `musicbox-lid`: pivot xoay tại cạnh bản lề sau để mở từ `0° → 30° → 95°` không xuyên thân hộp (có thể bọc `Group` bản lề trong Three.js nếu Meshy đặt tâm ở giữa).
  - `windup-key`: trục thân thẳng để xoay tròn 3 vòng (`3 × 360°`) đúng tâm cắm bên hông phải hộp nhạc.
  - `crystal-rose`: đế tròn cân giữa trục `Y` để xoay tại chỗ không đảo.
- **Vật liệu pha lê trong runtime:** Sau khi nạp GLB vào Three.js, cho phép tinh chỉnh lại lớp pha lê sang `MeshPhysicalMaterial` (hoặc vật liệu kính tối ưu theo preset mobile/desktop) để đạt hiệu ứng bắt sáng và phản chiếu chuẩn mockup.

## 4. Quy trình QA (Staging → Runtime)

1. Lưu ảnh tham chiếu (như `art/references/style-ref-musicbox.jpg`), file `.blend` gốc (nếu có) và ghi nhận nguồn/giấy phép trong `art/`.
2. Thả các file `.glb` vừa xuất từ Meshy Desktop / Blender vào **`.qa/models/`** (thư mục staging, không deploy).
3. Kiểm tra trực tiếp bằng loader Three.js trên trình duyệt:
   - So khớp kích thước, tỷ lệ và điểm lắp ghép giữa `musicbox-base`, `musicbox-lid`, `crystal-rose` và `windup-key`.
   - Kiểm tra normal, lỗ hổng mesh, độ mịn cánh hoa hồng và màu sắc kim loại/pha lê dưới ánh sáng đêm xuân.
   - Xác minh chuyển động: đóng kín nắp ở Home, mở nắp `30° → 95°` qua 3 nhịp, quay chìa khóa 3 vòng và xoay bông hồng không bị xuyên cắt hay lắc tâm.
4. Tối ưu lại mesh/texture nếu vượt ngân sách dung lượng; chỉ bật nén Draco/Meshopt/KTX2 khi loader web đã cấu hình decoder tương ứng và đã QA sau nén.
5. Chuyển bản đạt chuẩn vào `public/models/music-box/`, cập nhật `public/assets-manifest.json`. Không ghi đè file master nguồn bằng bản nén runtime.
6. Nếu dùng Blender MCP để sửa pivot/remesh: kiểm tra kết nối trước mỗi phiên, tách script `scripts/blender/` theo `build`/`validate`/`export` và chỉ thao tác trong collection được giao.
