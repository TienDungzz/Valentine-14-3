# Changelog

Nhật ký các thay đổi đã thực hiện của dự án **Valentine Trắng 14/3 — Hộp Nhạc Pha Lê**, sắp xếp theo ngày với **ngày mới nhất ở trên cùng**.

## 2026-12-28

### Giai đoạn 2 — Không gian 3D Đêm Xuân & Lắp ghép Hộp Nhạc Pha Lê (`feat/phase-2-scene1-musicbox`)

- Xây `src/engine/runtime/`: vòng lặp `RenderLoop` duy nhất (giới hạn `deltaSeconds ≤ 0.05s`, tự tạm dừng khi ẩn tab) và `WebGLRuntime` (ACES Filmic tone mapping, giới hạn DPR theo thiết bị, PMREM `RoomEnvironment`).
- Xây `src/engine/assets/`: `parseAssetsManifest` (validate URL tương đối cùng origin, kèm unit test) và `MusicBoxAssetLoader` (`GLTFLoader` có cache và `dispose()`).
- Xây `src/engine/music-box/`: nạp và căn chỉnh 3 file `.glb` thật (`musicbox-base`, `crystal-rose`, `windup-key`) bằng `Box3`, dựng **nắp pha lê bản lề trong suốt** (`MeshPhysicalMaterial`) khớp miệng hộp và texture khắc **`14 · 03`** dán tấm plaque trước.
- Xây `src/engine/effects/`: mặt bàn gỗ tối phản chiếu ánh đèn ấm (`ENV_CrystalTable`), trời đêm xuân, bụi sao pha lê (`Points`) và cánh hoa trắng mùa xuân (`InstancedMesh`, không tuyết).
- Xây `src/engine/camera/`: `CameraRig` responsive riêng cho Desktop/Mobile (kèm unit test) và parallax nhẹ.
- Nối `src/engine/scenes/story-scene.ts` với màn xem trước Cảnh 1 trong `src/app/App.tsx` (kiểm tra trạng thái đóng nắp `0°`, mở hé `30°`, mở rộng `95°`).

### Chốt Giai đoạn 1 & Quy chuẩn dự án (`main`)

- Bổ sung `AGENTS.md` và `CHANGELOG.md`.
- Hoàn tất Task `1.6`: đồng bộ trạng thái mở đầu `openingDoors → revealingCrystal` trong `src/domain/story/`, cập nhật câu dẫn Kính pha lê mờ ở `src/content/ui.vi.ts` và `STORY_TIMINGS.crystalRevealSeconds`.
- Push nhánh `feat/phase-1-foundation` và đồng bộ lên `origin/main`.

## 2026-12-27

- Tạo bộ 12 ảnh tham chiếu Multi-view 4 góc trực giao trong `art/references/` (`musicbox-base`, `crystal-rose`, `windup-key`).
- QA 3 model `.glb` từ Meshy Desktop, viết `scripts/assets/optimize-glb.ps1` nén texture chuẩn glTF 2.0 (`125.2 MB → 4.05 MB`) vào `public/models/music-box/` và khai báo `public/assets-manifest.json`.
- Lập kế hoạch chi tiết 6 giai đoạn (35 task có checkbox) trong `docs/implementation-plan.md`.
- Rẽ nhánh `feat/phase-1-foundation` và tạo 3 commit tách bạch cho tài liệu, nền tảng code và tài nguyên 3D.

## 2026-12-26

- Chốt ý tưởng **Valentine Trắng 14/3 — Hộp Nhạc Pha Lê Đêm Xuân: 3 Nhịp Lên Dây, 14 Vì Sao Trắng**, đổi màn Home sang **Kính pha lê mờ (`14 · 03`)**, bỏ hoàn toàn tuyết/băng mùa đông và thiết kế 2 cánh cửa cũ; cập nhật đồng bộ 15 tài liệu trong `docs/`.
- Khởi tạo khung dự án **Vite 8 + React 19 + TypeScript 6 strict + Three.js + CSS BEM** (`tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`).
- Thiết lập rào chắn chất lượng tự động: ESLint 9 (`jsx-a11y` + khóa chiều phụ thuộc tầng kiến trúc), Stylelint BEM, Prettier và Vitest + Testing Library.
- Cài đặt logic thuần `src/domain/messages/`, `src/domain/story/` và dữ liệu tiếng Việt `src/content/messages.vi.ts`, `src/content/ui.vi.ts` kèm bộ unit test đầu tiên.
