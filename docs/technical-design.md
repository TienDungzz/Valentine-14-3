# Thiết kế kỹ thuật — Valentine Trắng 14/3

## 1. Máy trạng thái (Story State Machine)

Phạm vi theo [yêu cầu sản phẩm](product-requirements.md). Lưu ý: Khung `src/domain/story` ở Mốc 1 cần đồng bộ tên trạng thái mở đầu sang `revealingCrystal` khi bắt đầu Mốc 2 theo thiết kế Home **Kính pha lê mờ** đã chốt.

### Trạng thái chính (`StoryPhase`)

```text
homeLoading ──(loadOk)──► homeReady ──(revealCrystal)──► revealingCrystal ──(crystalRevealed)──► scene1Ready
    ▲   │                                                                                          ▲   │
 (retry)│(loadFail)                                                                         (reset)│   │(windUp)
    │   ▼                                                                                          │   ▼
  homeError                                                                                      winding (step 1..3)
                                                                                                   │
                                                        ┌────(step 1 or 2 done)────────────────────┘
                                                        │
                                                        └────(step 3 done)──► transitioning ──(cameraArrived)──► scene2Ready
```

### Trạng thái đi kèm trong `StoryState`

- `phase`: `'homeLoading' | 'homeError' | 'homeReady' | 'revealingCrystal' | 'scene1Ready' | 'winding' | 'transitioning' | 'scene2Ready'`
- `windupCount`: `0 | 1 | 2 | 3` (số nhịp lên dây đã hoàn tất; bước đang chạy là `windupCount + 1` khi `phase === 'winding'`)
- `openedStarIds`: `ReadonlySet<StarId>` (tập các ID vì sao đã mở trong phiên hiện tại, tối đa 14 phần tử)
- `activeDialog`: `null | { kind: 'star'; starId: StarId } | { kind: 'finale' }` (chỉ tồn tại khi `phase === 'scene2Ready'`)
- `finaleUnlocked`: `boolean` (chuyển sang `true` ngay khi `openedStarIds.size === 14`)
- `finaleAutoShown`: `boolean` (đảm bảo hộp thoại lời kết chỉ tự động mở đúng 1 lần sau khi đóng hộp thoại vì sao thứ 14 vừa mở lần đầu; các lần sau người dùng mở chủ động qua nút “Đọc lại lời kết”)

Quy tắc chuyển trạng thái quan trọng:
- Không ghép các cờ boolean rời rạc tạo trạng thái mâu thuẫn.
- Chặn kích hoạt trùng ở cả UI lẫn controller trong `revealingCrystal`, `winding` và `transitioning`.
- **“Xem lại”** hủy toàn bộ timeline/animation đang chạy, đóng mọi hộp thoại, đặt `windupCount = 0`, `openedStarIds = empty`, `finaleUnlocked = false`, `finaleAutoShown = false`, và quay về `scene1Ready` (không hiện lại lớp kính Home).

## 2. Phân chia trách nhiệm module

- **Story state machine (`domain/story`):** Quy tắc chuyển trạng thái thuần cho Home, 3 nhịp lên dây, tiến độ 14 sao, mở khóa lời kết và reset. Không phụ thuộc DOM, React hay Three.js.
- **Star messages domain (`domain/messages`):** Schema và validation bộ dữ liệu (3 câu dẫn nhịp lên dây, đúng 14 lời nhắn ứng với `star-01..star-14`, 1 lời kết đặc biệt), hàm thuần tra cứu theo `StarId` và tính tiến độ `openedCount / 14`.
- **App controller (`app/model`):** Nối state machine với `StoryEngineAdapter` và các feature UI; quản lý `sessionToken` để bỏ qua callback async đến muộn sau reset hoặc unmount.
- **Engine 3D (`engine/`):**
  - `runtime/`: Vòng lặp render duy nhất, resize, pause/resume khi ẩn tab, dispose sạch.
  - `assets/`: Loader GLB/texture từ `public/models/`, cache và quản lý quyền sở hữu tài nguyên.
  - `music-box/`: Lắp ghép 4 phần tách rời (`musicbox-base`, `musicbox-lid`, `crystal-rose`, `windup-key`), dán texture sắc nét `14 · 03` lên tấm plaque trước, tinh chỉnh vật liệu pha lê (`MeshPhysicalMaterial`), điều khiển trục xoay chìa khóa, bản lề nắp và đế xoay bông hồng qua 3 nhịp.
  - `stars/`: Khởi tạo 14 vì sao định danh cố định, quỹ đạo bay từ hộp nhạc lên chòm trái tim **đối xứng gương (`1 + 6 + 1 + 6`)**, cập nhật trạng thái chưa mở (trắng ngọc + nét bạc mảnh) / đã mở (vàng champagne + nét vàng ấm).
  - `camera/`: Một timeline duy nhất điều khiển camera tiến nhẹ từ Home vào Cảnh 1, chuyển từ Cảnh 1 lên Cảnh 2 và responsive FOV cho desktop/mobile.
  - `effects/`: Mặt bàn gỗ tối phản chiếu ánh đèn ấm (`ENV_CrystalTable`), bụi ánh sao pha lê và cánh hoa trắng mùa xuân (`InstancedMesh`, không dùng tuyết).
- **UI features (`features/`):**
  - `home-entry/`: Lớp **Kính pha lê mờ (`14 · 03`)** bằng DOM/CSS + SVG (4 góc pha lê cắt cạnh, hiệu ứng tan kính tán sắc), trạng thái tải/lỗi.
  - `windup-controls/`: Nút lên dây `(1/3..3/3)`, chấm tiến độ 3 nhịp và câu dẫn ngắn.
  - `star-constellation/`: Lớp nút DOM truy cập tương đương cho 14 vì sao, huy hiệu `Đã mở: X/14`, nút “Đọc lại lời kết” và “Xem lại”.
  - `message-dialog/`: Hộp thoại kính mờ tối đọc lời nhắn từng vì sao (`focus trap`, `Escape`, trả focus).
  - `finale-letter/`: Hộp thoại đọc “Lời kết đêm 14/3”.

## 3. Dữ liệu 14 lời nhắn và tính toàn vẹn

- Toàn bộ nội dung tĩnh nằm trong `src/content/messages.vi.ts` và `src/content/ui.vi.ts`, không cần backend, tài khoản hay lưu trữ nhạy cảm.
- Hợp đồng dữ liệu bắt buộc kiểm tra lúc khởi tạo (`validateMessagesCatalog`):
  - `windupCaptions`: đúng 3 phần tử (`step: 1 | 2 | 3`), label và text không rỗng.
  - `starMessages`: đúng **14 phần tử** với `id` duy nhất `star-01` đến `star-14`, `order` từ `1` đến `14`, `title` và `text` không rỗng.
  - `finaleMessage`: `title`, mảng `paragraphs` không rỗng, `signature` không rỗng.
- Mỗi lượt chọn vì sao `starId` khi `phase === 'scene2Ready'` và `activeDialog === null`:
  1. Tra cứu trực tiếp lời nhắn 1–1 theo `starId` (không gọi random).
  2. Nếu `starId` chưa nằm trong `openedStarIds`, thêm vào tập mới (nếu đã có, giữ nguyên tập để chống đếm trùng).
  3. Mở `{ kind: 'star', starId }`.
- Khi đóng hộp thoại vì sao: nếu `openedStarIds.size === 14 && !finaleAutoShown`, tự động đánh dấu `finaleAutoShown = true`, kích hoạt hiệu ứng nối sáng trọn vẹn 14 vì sao trong engine và mở `{ kind: 'finale' }`.
- Render mọi chuỗi nội dung dưới dạng text thuần, tuyệt đối không chèn HTML từ dữ liệu.

## 4. Hoạt cảnh, tọa độ 3D và vòng đời

- **3 nhịp lên dây (4 + 5 + 5 = 14 sao):** Mỗi nhịp xoay chìa khóa lên dây 1 vòng hoàn chỉnh (`360°`), mở nắp bản lề theo mốc (`0° → 30° → 95°`), quay bông hồng pha lê và giải phóng nhóm sao tương ứng bay lên đúng vị trí đối xứng trên chòm trái tim.
- **Tọa độ đối xứng 14 vì sao (`1 + 6 + 1 + 6`):** Định nghĩa nửa trái gồm 6 điểm `( -dx_i, y_i )` rồi sinh tự động 6 điểm đối xứng `( +dx_i, y_i )` cùng 2 điểm trục giữa `(0, y_cleft)` và `(0, y_tip)` — đảm bảo đối xứng toán học tuyệt đối trên cả Desktop và Mobile.
- **Một không gian duy nhất:** Camera timeline chuyển mượt từ góc mờ Home → cận cảnh hộp nhạc Cảnh 1 → toàn cảnh chòm 14 vì sao Cảnh 2 mà không tháo/dựng lại scene. Chỉ bật chọn vì sao khi `phase === 'scene2Ready'`.
- **Chiếu tọa độ & Accessibility cho 14 vì sao:** Engine chiếu vị trí 2D của 14 vì sao cho lớp nút DOM tương ứng (vùng chạm ≥ `44 × 44` CSS px); giữ thứ tự `Tab` cố định `1 → 14`, không cấp phát lại DOM mỗi frame.
- **Reset & Cleanup:** Hủy mọi timeline/listener đang chạy, đưa hộp nhạc, chìa khóa, bông hồng, 14 vì sao và camera về trạng thái ban đầu; không nhân đôi mesh, material hay event listener khi nhấn “Xem lại” nhiều lần.
- **Tab ẩn & Resize:** Tạm dừng render loop khi `document.hidden === true`, giới hạn `deltaSeconds ≤ 0.05s` khi resume. Resize cập nhật kích thước canvas, camera và vùng chọn mà không làm mất tiến độ hay đóng hộp thoại đang mở.

## 5. Lớp Home — Kính pha lê mờ (`14 · 03`)

- Triển khai bằng DOM/CSS + SVG trong `features/home-entry`; không cần mô hình 3D riêng cho lớp kính mở đầu.
- 4 góc pha lê cắt cạnh, lớp kính mờ (`backdrop-filter` có fallback nền bán trong suốt cho máy yếu) và cụm nội dung trung tâm là các lớp riêng biệt; chỉ animate `transform` và `opacity` để tránh layout thrashing.
- Cảnh 3D Cảnh 1 (hộp nhạc đóng nắp trên bàn gỗ tối) được hiển thị mờ phía sau lớp kính ngay khi `homeReady`, nhưng toàn bộ điều khiển/focus của cảnh bị khóa (`inert` / `aria-hidden`) cho đến khi hiệu ứng mở kính kết thúc.
- Một callback duy nhất chuyển sang `scene1Ready`; có đường hoàn tất trực tiếp cho `prefers-reduced-motion` không phụ thuộc sự kiện `transitionend`. Nếu resize hoặc đổi giảm chuyển động giữa lúc mở kính, hiệu ứng vẫn kết thúc sạch, không kẹt lớp phủ.

## 6. Quy chuẩn và sản xuất mô hình

Triển khai theo [quy chuẩn code](coding-standards.md), [cấu trúc thư mục](folder-structure.md) và [quy trình dựng mô hình 3D](blender-workflow.md). Các model `.glb` tách rời tạo bằng Meshy Desktop / Blender đi qua `.qa/models/` để QA trực tiếp trên Three.js trước khi đưa vào `public/models/`.
