# Thiết kế kỹ thuật — Valentine Trắng 14/3

## 1. Máy trạng thái (Story State Machine)

Thiết kế này định nghĩa kiến trúc mục tiêu, chưa xác nhận runtime hoặc mã nguồn đã tồn tại. Phạm vi theo [yêu cầu sản phẩm](product-requirements.md).

### Trạng thái chính (`StoryPhase`)

```text
homeLoading ──(loadOk)──► homeReady ──(openDoors)──► openingDoors ──(doorsOpened)──► scene1Ready
    ▲   │                                                                               ▲   │
 (retry)│(loadFail)                                                              (reset)│   │(windUp)
    │   ▼                                                                               │   ▼
  homeError                                                                           winding (step 1..3)
                                                                                        │
                                              ┌────(step 1 or 2 done)───────────────────┘
                                              │
                                              └────(step 3 done)──► transitioning ──(cameraArrived)──► scene2Ready
```

### Trạng thái đi kèm trong `StoryState`

- `phase`: `'homeLoading' | 'homeError' | 'homeReady' | 'openingDoors' | 'scene1Ready' | 'winding' | 'transitioning' | 'scene2Ready'`
- `windupCount`: `0 | 1 | 2 | 3` (số nhịp lên dây đã hoàn tất; bước đang chạy là `windupCount + 1` khi `phase === 'winding'`)
- `openedStarIds`: `ReadonlySet<StarId>` (tập các ID vì sao đã mở trong phiên hiện tại, tối đa 14 phần tử)
- `activeDialog`: `null | { kind: 'star'; starId: StarId } | { kind: 'finale' }` (chỉ tồn tại khi `phase === 'scene2Ready'`)
- `finaleUnlocked`: `boolean` (chuyển sang `true` ngay khi `openedStarIds.size === 14`)
- `finaleAutoShown`: `boolean` (đảm bảo hộp thoại lời kết chỉ tự động mở đúng 1 lần sau khi đóng hộp thoại vì sao thứ 14 vừa mở lần đầu; các lần sau người dùng mở chủ động qua nút “Đọc lại lời kết”)

Quy tắc chuyển trạng thái quan trọng:
- Không ghép các cờ boolean rời rạc tạo trạng thái mâu thuẫn.
- Chặn kích hoạt trùng ở cả UI lẫn controller trong `openingDoors`, `winding` và `transitioning`.
- **“Xem lại”** hủy toàn bộ timeline/animation đang chạy, đóng mọi hộp thoại, đặt `windupCount = 0`, `openedStarIds = empty`, `finaleUnlocked = false`, `finaleAutoShown = false`, và quay về `scene1Ready` (không quay lại Home).

## 2. Phân chia trách nhiệm module

- **Story state machine (`domain/story`):** Quy tắc chuyển trạng thái thuần, kiểm soát 3 nhịp lên dây, tiến độ 14 sao, mở khóa lời kết và reset. Không biết DOM, React hay Three.js.
- **Star messages domain (`domain/messages`):** Schema và validation bộ dữ liệu (3 câu dẫn nhịp lên dây, đúng 14 lời nhắn ứng với `star-01..star-14`, 1 lời kết đặc biệt), hàm thuần tra cứu theo `StarId`, đánh dấu đã mở và tính tiến độ `openedCount / 14`.
- **App controller (`app/model`):** Nối state machine với adapter engine 3D và các feature UI; quản lý phiên async (`sessionToken`) để bỏ qua callback đến muộn sau reset hoặc unmount.
- **Engine 3D (`engine/`):**
  - `runtime/`: Vòng lặp render duy nhất, resize, pause/resume khi ẩn tab, dispose sạch.
  - `assets/`: Loader GLB/texture, cache và quản lý quyền sở hữu tài nguyên.
  - `music-box/`: Hộp nhạc pha lê, chìa khóa lên dây, nắp bản lề, bông hồng pha lê xoay và timeline cho 3 nhịp lên dây.
  - `stars/`: Khởi tạo 14 vì sao định danh cố định, quỹ đạo bay từ hộp nhạc lên chòm sao (4 + 5 + 5), cập nhật trạng thái chưa mở / đã mở và nối đường sáng chòm sao.
  - `camera/`: Một timeline duy nhất điều khiển camera chuyển từ Cảnh 1 lên Cảnh 2 và responsive FOV cho desktop/mobile.
  - `effects/`: Hạt tuyết rơi, ánh sáng ấm, bụi pha lê và hậu cảnh trời đêm.
- **UI features (`features/`):**
  - `home-entry/`: Lớp hai cánh cửa DOM/CSS `14 · 03`, trạng thái tải/lỗi.
  - `windup-controls/`: Nút lên dây `(1/3..3/3)`, chỉ báo tiến độ 3 nhịp và câu dẫn ngắn.
  - `star-constellation/`: Lớp nút DOM truy cập tương đương cho 14 vì sao (chiếu tọa độ 2D hoặc danh sách điều hướng ổn định), bộ đếm `X/14`, nút “Đọc lại lời kết” và “Xem lại”.
  - `message-dialog/`: Hộp thoại đọc lời nhắn của từng vì sao (`focus trap`, `Escape`, trả focus).
  - `finale-letter/`: Hộp thoại đọc “Lời kết đêm 14/3”.

## 3. Dữ liệu 14 lời nhắn và tính toàn vẹn

- Toàn bộ nội dung tĩnh nằm trong `src/content/messages.vi.ts` và `src/content/ui.vi.ts`, không cần backend, tài khoản hay lưu trữ nhạy cảm.
- Hợp đồng dữ liệu bắt buộc kiểm tra lúc khởi tạo (`validateMessagesCatalog`):
  - `windupCaptions`: đúng 3 phần tử (`step: 1 | 2 | 3`), text không rỗng.
  - `starMessages`: đúng **14 phần tử** với `id` duy nhất `star-01` đến `star-14`, `order` từ `1` đến `14`, `title` và `text` không rỗng.
  - `finaleMessage`: `title`, mảng `paragraphs` không rỗng, `signature` không rỗng.
- Mỗi lượt chọn vì sao `starId` khi `phase === 'scene2Ready'` và `activeDialog === null`:
  1. Tra cứu trực tiếp lời nhắn theo `starId` (ánh xạ 1–1 cố định, không gọi random).
  2. Kiểm tra xem `starId` đã nằm trong `openedStarIds` chưa; nếu chưa thì tạo tập mới bổ sung `starId` (nếu đã có, giữ nguyên tập để không đếm trùng).
  3. Mở `{ kind: 'star', starId }`.
- Khi đóng hộp thoại vì sao: nếu `openedStarIds.size === 14 && !finaleAutoShown`, tự động đánh dấu `finaleAutoShown = true`, kích hoạt hiệu ứng nối sáng trọn vẹn 14 vì sao trong engine và mở `{ kind: 'finale' }`.
- Render mọi chuỗi nội dung dưới dạng text thuần, tuyệt đối không chèn HTML từ dữ liệu.

## 4. Hoạt cảnh, tọa độ 3D và vòng đời

- **3 nhịp lên dây (4 + 5 + 5 = 14 sao):** Mỗi nhịp xoay chìa khóa lên dây một vòng hoàn chỉnh, cập nhật góc mở nắp bản lề và tốc độ xoay bông hồng pha lê, đồng thời giải phóng nhóm sao tương ứng bay lên vị trí định sẵn trên vòm chòm sao.
- **Một không gian duy nhất:** Camera timeline chuyển mượt từ góc cận hộp nhạc sang góc toàn cảnh chòm 14 vì sao mà không tháo/dựng lại scene. Chỉ bật chọn vì sao khi `phase === 'scene2Ready'`.
- **Chiếu tọa độ & Accessibility cho 14 vì sao:** Engine cung cấp vị trí màn hình (projected 2D) của 14 vì sao hoặc danh sách trạng thái cho lớp nút DOM tương ứng với vùng chạm ≥ 44 × 44 CSS px. Không tạo lại DOM mỗi frame; cập nhật transform nhẹ và giữ thứ tự Tab cố định từ 1 đến 14.
- **Reset & Cleanup:** Hủy mọi timeline/listener đang chạy, đưa hộp nhạc, chìa khóa, bông hồng, 14 vì sao và camera về trạng thái ban đầu; không nhân đôi mesh, material hay event listener khi nhấn “Xem lại” nhiều lần.
- **Tab ẩn & Resize:** Tạm dừng render loop khi `document.hidden === true`, giới hạn `deltaTime` khi resume. Resize cập nhật kích thước canvas, camera và tọa độ vùng chọn mà không làm mất tiến độ hay đóng hộp thoại đang đọc.

## 5. Lớp Home — Hai cánh mở (`14 · 03`)

- Triển khai bằng DOM/CSS + SVG trong `features/home-entry`; không cần mô hình Blender riêng cho hai cánh cửa.
- Hai cánh và lớp nội dung trung tâm là các lớp riêng; dùng `transform` và `opacity` để tránh layout thrashing.
- Khóa tương tác và ẩn khỏi cây truy cập (`inert` / `aria-hidden`) toàn bộ cảnh bên dưới khi cửa đang đóng.
- Một callback duy nhất chuyển sang `scene1Ready` sau khi mở cửa; có đường hoàn tất trực tiếp cho `prefers-reduced-motion` mà không phụ thuộc sự kiện `transitionend`.
- Nếu người dùng resize hoặc đổi tùy chọn giảm chuyển động giữa lúc mở cửa, hiệu ứng phải kết thúc hợp lệ, không kẹt lớp che.

## 6. Quy chuẩn và sản xuất mô hình

Triển khai theo [quy chuẩn code](coding-standards.md) và [cấu trúc thư mục](folder-structure.md). Có thể dùng Blender MCP để dựng/chỉnh hộp nhạc, chìa khóa, bông hồng pha lê và mẫu vì sao theo [quy trình Blender](blender-workflow.md); web tải GLB đã xuất trong `public/` (hoặc kết hợp hình học procedural Three.js cho prototype), hoàn toàn không phụ thuộc kết nối Blender lúc chạy.
