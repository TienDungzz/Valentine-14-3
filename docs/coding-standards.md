# Quy chuẩn code và CSS BEM — Valentine Trắng 14/3

## 1. Phạm vi và định dạng

Áp dụng cho trải nghiệm **Hộp Nhạc Pha Lê — 3 Nhịp Lên Dây, 14 Vì Sao Trắng** tại [yêu cầu sản phẩm](product-requirements.md), theo [cấu trúc thư mục](folder-structure.md).

- Văn bản UTF-8, LF, có newline cuối file; TypeScript/CSS thụt 2 spaces; Python Blender 4 spaces.
- TypeScript `strict: true`; ưu tiên `const`, không dùng `any` để tắt kiểm tra kiểu. Dữ liệu ngoài module bắt đầu từ `unknown` rồi validate rõ ràng.
- Đặt tên: biến/hàm `camelCase`; type/interface/component `PascalCase`; hằng cấu hình `UPPER_SNAKE_CASE` (ví dụ `WINDUP_TOTAL_STEPS = 3`, `STAR_TOTAL_COUNT = 14`); thư mục `kebab-case`.
- Hàm có động từ rõ ràng: `openDoors`, `windUpMusicBox`, `openStarMessage`, `closeActiveDialog`, `openFinaleLetter`, `resetStory`, `disposeScene`.
- Thời gian ghi rõ đơn vị: `durationSeconds`, `elapsedMs`, `deltaSeconds`.
- Component và stylesheet đặt cạnh nhau: `MessageDialog.tsx`, `MessageDialog.css`. Logic thuần đặt cạnh unit test: `story-machine.ts`, `story-machine.test.ts`.
- Không tắt lint toàn file hoặc nuốt lỗi bằng `catch` rỗng.

## 2. Trạng thái và logic thuần

- Dùng union/state machine cho `homeLoading`, `homeError`, `homeReady`, `openingDoors`, `scene1Ready`, `winding`, `transitioning`, `scene2Ready`. Không ghép nhiều boolean gây trạng thái mâu thuẫn.
- Logic tiến độ 3 nhịp (`0..3`), ánh xạ 14 vì sao (`star-01..star-14`), chống đếm trùng và điều kiện mở khóa Lời kết 14/14 nằm hoàn toàn ở `domain/`, bất biến và thuần khiết.
- Mọi thông số cấu hình (số nhịp = 3, phân bổ sao 4/5/5 = 14, thời lượng mỗi nhịp, thời lượng chuyển camera, tọa độ chòm sao) tập trung tại `shared/config/`, không rải magic number qua nhiều file.
- Dữ liệu nội dung (`content/messages.vi.ts`, `content/ui.vi.ts`) là bất biến (`as const` / `readonly`).
- Mọi thao tác async dùng `sessionToken` để bỏ qua kết quả đến muộn sau khi reset hoặc unmount. Không khởi động hoạt cảnh trùng khi đang ở `openingDoors`, `winding` hoặc `transitioning`.

## 3. Render 3D, animation và tài nguyên

- Chỉ có một nơi sở hữu vòng lặp `requestAnimationFrame` (`engine/runtime/`); giới hạn `deltaSeconds` (ví dụ ≤ 0.05s) để tránh nhảy khung hình sau khi quay lại tab.
- UI chỉ gửi lệnh qua API engine adapter ở tầng `app/`. Engine tuyệt đối không import component, hook hay store của UI.
- Một timeline duy nhất quản lý camera chuyển cảnh; tránh nhiều hệ thống cùng ghi `position`/`quaternion` của camera hoặc các bộ phận hộp nhạc.
- Khai báo rõ chủ sở hữu cho `geometry`, `material`, `texture`, `mixer`, `listener` và `timeline`. Cleanup đúng chủ sở hữu; không dispose geometry/material dùng chung của 14 vì sao khi vẫn còn instance sử dụng.
- Tạm dừng khi tab ẩn (`visibilitychange`), resume mượt không chạy dồn. `resetStory` có thể gọi lặp lại nhiều lần mà không nhân đôi mesh, hạt tuyết hay listener.
- Dùng instancing/pooling cho tuyết rơi và sao trang trí nền; không cấp phát `Vector3`/geometry/material mới mỗi frame. Chỉ raycast/hit-test đúng nhóm **14 vì sao tương tác**.

## 4. UI và CSS BEM

Dùng CSS thuần theo quy ước **BEM**:

| Loại | Ví dụ |
| --- | --- |
| Block | `home-entry`, `windup-controls`, `star-constellation`, `message-dialog`, `finale-letter` |
| Element | `home-entry__door`, `windup-controls__step`, `message-dialog__body` |
| Modifier | `home-entry__door--left`, `star-constellation__node--opened`, `message-dialog--open` |
| Class gốc kèm modifier | `star-constellation__node star-constellation__node--opened` |

- Không lồng nhiều tầng element theo cây DOM (`block__a__b`); không dùng selector ID, selector sâu hoặc `!important` để sửa xung đột.
- Modifier CSS không thay thế thuộc tính ngữ nghĩa (`disabled`, `aria-disabled`, `aria-pressed`, `aria-hidden`, `inert`).
- Token màu 14/3 (xanh đêm, trắng ngọc, bạc pha lê, vàng champagne, hồng phấn nhẹ), spacing, typography và z-index tập trung tại `src/shared/styles/tokens.css`.
- Không đảo màu cảnh 3D theo theme sáng/tối hệ thống.
- Mobile-first, vùng nhấn tối thiểu `44 × 44` CSS px, focus ring rõ ràng, hỗ trợ `prefers-reduced-motion` ở cả CSS lẫn timeline 3D.

## 5. Python Blender (`scripts/blender/`)

- Script `bpy` có hàm vào rõ ràng, nhận đường dẫn qua tham số; không nhúng đường dẫn máy cá nhân.
- Tìm shader node theo `type` thay vì tên hiển thị có thể bị bản địa hóa; kiểm tra API/enum trên phiên bản Blender đang kết nối.
- Script chỉ tác động collection/object thuộc phạm vi tác vụ; không xóa toàn scene hay ghi đè file master ngoài phạm vi.
- Tách riêng bước `build`, `validate` và `export`; ghi `random seed` nếu bố trí hạt/chi tiết có yếu tố ngẫu nhiên.

## 6. Import và hoàn thành thay đổi

Tuân thủ chiều phụ thuộc tại [cấu trúc thư mục](folder-structure.md); ưu tiên named export và `import type`. Khi khởi tạo toolchain, cung cấp đầy đủ các lệnh: `build`, `typecheck`, `lint`, `lint:css`, `format:check` và `test`.

Một thay đổi chỉ được xem là hoàn thành khi: đúng hành vi theo đặc tả, chạy qua các bước kiểm tra phù hợp, đã xem UI ở kích thước desktop/mobile và kiểm chứng tài nguyên 3D trực tiếp trong runtime web. Xem thêm [quality checks](quality-checks.md).
