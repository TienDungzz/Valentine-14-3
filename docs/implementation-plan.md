# Kế hoạch triển khai chi tiết theo giai đoạn — Valentine Trắng 14/3

Phạm vi theo [yêu cầu sản phẩm](product-requirements.md), hình ảnh theo [storyboard](scene-design.md), thiết kế kỹ thuật tại [technical-design.md](technical-design.md) và bộ 5 mockup **Kính Pha Lê Đêm Xuân Tháng 3** đã chốt.

---

## Giai đoạn 1 — Nền tảng kỹ thuật, Tài nguyên 3D & Domain lõi
**Mục tiêu:** Chốt đặc tả, dựng bộ khung dự án dễ bảo trì có rào chắn kiểm tra tự động, hoàn tất logic thuần `domain/` và tối ưu 3 model `.glb` từ Meshy.

- [x] **1.1** Cập nhật đồng bộ toàn bộ 15 tài liệu `docs/` theo thiết kế **Kính Pha Lê Đêm Xuân Tháng 3** (bỏ tuyết mùa đông & cửa mở cũ).
- [x] **1.2** Khởi tạo stack **Vite 8 + React + TypeScript 6 strict + Three.js + CSS BEM** kèm `tsconfig.app.json` / `tsconfig.node.json`.
- [x] **1.3** Cấu hình rào chắn chất lượng tự động: ESLint 9 (`jsx-a11y` + khóa chiều phụ thuộc tầng), Stylelint BEM, Prettier, Vitest + Testing Library.
- [x] **1.4** Cài đặt `src/domain/messages/`, `src/domain/story/`, `src/content/*.vi.ts`, `src/shared/styles/`, `src/shared/config/` và vượt qua 10/10 unit test.
- [x] **1.5** Tạo bộ 12 ảnh Multi-view 4 góc (`art/references/`), QA và tối ưu 3 model `.glb` từ Meshy (`125.2 MB → 4.05 MB`) vào `public/models/music-box/` + cập nhật `public/assets-manifest.json`.
- [x] **1.6** Đồng bộ tên trạng thái mở đầu trong `src/domain/story/` (`openingDoors → revealingCrystal`), `src/content/ui.vi.ts` (câu dẫn Kính pha lê mờ), `src/shared/config/story-config.ts` và cập nhật unit test tương ứng.

**Điều kiện hoàn thành (DoD):** `npm run check` và `npm run build` xanh 100%, 3 file `.glb` hợp lệ trong `public/models/music-box/`.

---

## Giai đoạn 2 — Không gian 3D Đêm Xuân & Lắp ghép Hộp Nhạc Pha Lê
**Mục tiêu:** Dựng nền engine Three.js tách biệt hoàn toàn khỏi React, nạp và lắp khớp 3 model `.glb` thật cùng nắp pha lê Three.js và chữ `14 · 03` sắc nét.

- [x] **2.1** Xây `src/engine/runtime/`: vòng lặp `requestAnimationFrame` duy nhất, giới hạn `deltaSeconds ≤ 0.05s`, tạm dừng khi tab ẩn (`visibilitychange`), resize theo DPR có trần và `dispose()` sạch GPU.
- [x] **2.2** Xây `src/engine/assets/`: `GLTFLoader` đọc từ `public/assets-manifest.json`, validate manifest/URL, cache tài nguyên dùng chung và xử lý lỗi tải rõ ràng.
- [x] **2.3** Xây `src/engine/music-box/`: nạp `musicbox-base.glb`, `crystal-rose.glb`, `windup-key.glb`, tự đo `Box3` để chuẩn hóa tỷ lệ/vị trí khớp từng milimet (đế hoa nằm gọn trong lòng hộp, chìa khóa cắm chuẩn trục `X` bên hông phải).
- [x] **2.4** Dựng **nắp pha lê vát cạnh có bản lề** (`MeshPhysicalMaterial` trong suốt + viền kim loại vàng champagne + khóa cài nhỏ) đo khít 100% miệng hộp `musicbox-base.glb`, kèm texture chữ **`14 · 03`** sắc nét dán lên tấm plaque mặt trước.
- [x] **2.5** Xây `src/engine/effects/`: bầu trời đêm xuân xanh thẫm (`#080D1C`), **mặt bàn gỗ tối phản chiếu ánh đèn vàng champagne ấm** (`ENV_CrystalTable`), hệ hạt bụi ánh sao pha lê (`Points`) và cánh hoa trắng mùa xuân (`InstancedMesh`, không có tuyết).
- [x] **2.6** Xây `src/engine/camera/`: góc nhìn Cảnh 1 responsive riêng cho Desktop và Mobile (đảm bảo toàn bộ hộp nhạc + chìa khóa hiển thị cân đối, không bị nút dưới che).

**Điều kiện hoàn thành (DoD):** Mở trình duyệt thấy chiếc Hộp Nhạc Pha Lê thật trên bàn gỗ tối vương cánh hoa trắng khớp sát Mockup 2; không lỗi console, không vỡ material hay lệch pivot.

---

## Giai đoạn 3 — Màn hình Home "Kính Pha Lê Mờ (`14 · 03`)" & Điều phối App
**Mục tiêu:** Hoàn thiện lớp giao diện mở đầu **Kính pha lê mờ** tải ngầm Cảnh 1 và nối sạch `domain/story` ↔ `engine` thông qua `app/model`.

- [ ] **3.1** Xây `src/shared/lib/`: tiện ích `prefers-reduced-motion` (hỗ trợ cả hệ thống lẫn nút bật/tắt thủ công) và `focus-trap` tái sử dụng cho hộp thoại.
- [ ] **3.2** Xây `src/shared/ui/`: các thành phần cơ bản (nút pill phát sáng chuẩn vùng chạm ≥ `44 × 44px`, badge kính mờ, dialog nền tảng).
- [ ] **3.3** Xây `src/app/model/`: Story controller kết nối `domain/story` state machine với `StoryEngineAdapter`, quản lý `sessionToken` hủy callback đến muộn và chặn kích hoạt trùng.
- [ ] **3.4** Xây `src/features/home-entry/`: lớp **Kính pha lê mờ (`14 · 03`)** với 4 góc kính cắt cạnh CSS/SVG, huy hiệu `14 · 03`, tiêu đề/CTA giữa, logo góc trên trái, nút **“Giảm chuyển động”** góc dưới phải, trạng thái tải thật & báo lỗi kèm **“Thử lại”**.
- [ ] **3.5** Cài đặt hiệu ứng mở kính (vầng sáng ấm lan tỏa làm tan lớp kính pha lê + camera tiến nhẹ vào Cảnh 1; hỗ trợ đường hoàn tất trực tiếp khi bật giảm chuyển động), khóa tương tác/`inert` cảnh dưới khi kính chưa mở và chuyển focus chuẩn sang nút **“Lên dây cót (1/3)”**.
- [ ] **3.6** Viết unit/integration test cho `home-entry` (tải lỗi/thử lại, nhấn nhanh không chạy trùng, reduced motion, không lộ scene khi kính đang phủ).

**Điều kiện hoàn thành (DoD):** Luồng `homeLoading → homeReady → revealingCrystal → scene1Ready` hoạt động mượt trên Desktop & Mobile, qua sạch `npm run check`.

---

## Giai đoạn 4 — Hoạt cảnh 3 Nhịp Lên Dây & Chuyển cảnh liền mạch
**Mục tiêu:** Hiện thực hóa trọn vẹn cơ chế **3 nhịp lên dây cót** thả **`4 + 5 + 5 = 14` vì sao** và chuyển camera mượt trong cùng một không gian 3D.

- [ ] **4.1** Xây `src/features/windup-controls/`: thanh chấm tiến độ `0/3 → 3/3`, câu dẫn nghiêng ngắn có `aria-live="polite"`, nút **“Lên dây cót (1/3)” → “(2/3)” → “(3/3)”** tự khóa khi đang chạy nhịp.
- [ ] **4.2** Lập trình timeline 3 nhịp trong `src/engine/music-box/`: mỗi nhịp xoay chìa khóa 1 vòng (`360°`), mở nắp bản lề (`0° → 30° → 95°`), tăng dần ánh sáng vàng champagne bên trong và bật/tăng độ mượt xoay bông hồng pha lê.
- [ ] **4.3** Xây `src/engine/stars/` (phần bay lên): tạo hình học 14 vì sao pha lê 5 cánh cắt cạnh dùng chung 1 geometry; giải phóng làn sao bay lên từ miệng hộp nhạc kèm vệt bụi sáng theo 3 đợt **`4 + 5 + 5 = 14` sao**.
- [ ] **4.4** Lập trình camera timeline đơn nhất trong `src/engine/camera/`: sau nhịp 3, lùi camera thu nhỏ Hộp Nhạc Pha Lê xuống bệ gỗ tối ở mép dưới đồng thời ngẩng lên bầu trời đêm xuân theo 14 vì sao.
- [ ] **4.5** Cài đặt chế độ giảm chuyển động cho cả 3 nhịp và chuyển cảnh (rút gọn/bỏ quỹ đạo camera dài nhưng giữ trọn đủ 3 nhịp → Cảnh 2) và kiểm tra tạm dừng/tiếp tục khi ẩn tab.

**Điều kiện hoàn thành (DoD):** Nhấn đủ 3 nhịp chạy mượt không thể spam trùng, hộp nhạc mở đúng bản lề không xuyên vật thể, chuyển cảnh liền mạch sang Cảnh 2 trên cả Desktop và Mobile.

---

## Giai đoạn 5 — Cảnh 2: Chòm Trái Tim 14 Vì Sao Đối Xứng & Lời Kết 14/14
**Mục tiêu:** Hoàn thiện tương tác chọn từng ngôi sao trong chòm **14 vì sao đối xứng gương (`1 + 6 + 1 + 6`)**, đếm tiến độ `0/14 → 14/14`, hộp thoại lời nhắn, **Lời kết đêm 14/3** và **“Xem lại”**.

- [ ] **5.1** Hoàn thiện bố cục toán học chòm sao trong `src/engine/stars/`: đặt 1 sao hõm trên (`x = 0`), 1 sao đỉnh dưới (`x = 0`) và 6 cặp sao trái/phải đối xứng gương tuyệt đối `(±dx, y)`, chia 2 preset gọn riêng cho Desktop (chừa khoảng bên phải cho hộp thoại) và Mobile (chừa khoảng đáy cho hộp thoại).
- [ ] **5.2** Cài đặt trạng thái thị giác 14 vì sao & đường nối chòm sao: sao chưa mở sáng trắng ngọc + đường tơ bạc mờ; sao đã mở đổi ánh vàng champagne ấm + nối nét vàng sáng; mở đủ `14/14` kích hoạt hiệu ứng nối sáng trọn trái tim.
- [ ] **5.3** Xây `src/features/star-constellation/`: chiếu tọa độ 2D từ engine sang 14 nút DOM truy cập được (`≥ 44 × 44px`, thứ tự `Tab` cố định `1 → 14`, nhãn rõ *“Chưa mở”* / *“Đã mở”*), thanh HUD trên cùng (**“Đã mở: X/14”**, hướng dẫn, nút **“Xem lại”**, nút **“Đọc lại lời kết”** sau 14/14).
- [ ] **5.4** Xây `src/features/message-dialog/`: hộp thoại kính mờ tối hiển thị **“VÌ SAO SỐ X/14”**, tiêu đề và lời nhắn text thuần; hỗ trợ `focus trap`, `Escape`, nút **“Đóng”** và trả focus về đúng vì sao đã mở.
- [ ] **5.5** Xây `src/features/finale-letter/`: hộp thoại **“Lời kết đêm 14/3”** tự động mở đúng 1 lần ngay khi đóng hộp thoại của vì sao thứ 14 vừa mở lần đầu; cho phép mở lại bất cứ lúc nào qua nút **“Đọc lại lời kết”**.
- [ ] **5.6** Nối nút **“Xem lại”** (`resetStory`): hủy timeline, đóng mọi hộp thoại, đưa `windupCount = 0`, `openedStarIds = empty`, đóng nắp hộp nhạc, thu hồi 14 vì sao và đưa camera về đầu `scene1Ready` (không hiện lại lớp kính Home) + viết integration test trọn luồng.

**Điều kiện hoàn thành (DoD):** Mở đúng 1–1 cả 14 sao, mở lại sao cũ không tăng bộ đếm, đủ `14/14` tự mở Lời kết đúng 1 lần, “Xem lại” reset sạch không nhân đôi tài nguyên.

---

## Giai đoạn 6 — Kiểm thử toàn diện, Tối ưu Mobile & Đóng gói phát hành
**Mục tiêu:** Đảm bảo chất lượng sản phẩm thực tế trên nhiều kích thước màn hình, thiết bị yếu và trình đọc màn hình trước khi phát hành.

- [ ] **6.1** Kiểm thử trực quan & tương tác trực tiếp trên trình duyệt cho đầy đủ các khung hình: `320`, `390`, `768`, `1440` CSS px, xoay ngang, zoom `200%` và `safe-area-inset`.
- [ ] **6.2** Kiểm thử truy cập (A11y): điều hướng toàn bộ hành trình chỉ bằng bàn phím (`Tab`, `Shift+Tab`, `Enter`, `Space`, `Escape`), kiểm tra `aria-live`, focus ring và chế độ **“Giảm chuyển động”**.
- [ ] **6.3** Kiểm thử độ ổn định: lặp liên tiếp 5–10 vòng **3 nhịp → mở sao → Xem lại**, thử ẩn/hiện tab giữa chừng, resize khi đang mở hộp thoại, giả lập tải lỗi GLB và bấm **“Thử lại”**.
- [ ] **6.4** Tối ưu hiệu năng thực tế: đo frame time, draw calls, dung lượng tải; tinh chỉnh preset giảm hạt bụi sao/cánh hoa/DPR cho thiết bị yếu (vẫn giữ trọn 14 vì sao).
- [ ] **6.5** Chạy trọn cổng chất lượng (`npm run check`, `npm run build`) và kiểm tra thư mục `dist/` sạch hoàn toàn (không lẫn `.qa/`, `art/`, `.blend`, script nội bộ).
- [ ] **6.6** Ghi nhận kết quả kiểm thử thực tế, giới hạn còn lại (nếu có) và sẵn sàng deploy HTTPS.

**Điều kiện hoàn thành (DoD):** Đạt toàn bộ tiêu chí tại [testing-strategy.md](file:///c:/Users/trant/Desktop/Source/Valentine-White/docs/testing-strategy.md) và [quality-checks.md](file:///c:/Users/trant/Desktop/Source/Valentine-White/docs/quality-checks.md).
