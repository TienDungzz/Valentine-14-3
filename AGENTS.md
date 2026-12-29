# AGENTS.md — Valentine Trắng 14/3 (Hộp Nhạc Pha Lê)

Tài liệu hướng dẫn làm việc nhanh cho mọi AI agent và lập trình viên tham gia repo `Valentine-White`.

## 1. Tổng quan sản phẩm (Phạm vi hiện hành)

- **Chủ đề:** Trải nghiệm web 3D kể chuyện cho ngày **Valentine Trắng (14/3)** — **Hộp Nhạc Pha Lê Đêm Xuân: 3 Nhịp Lên Dây, 14 Vì Sao Trắng**.
- **Luồng trải nghiệm:**
  1. **Home — Kính pha lê mờ (`14 · 03`):** 4 góc kính pha lê cắt cạnh (CSS/SVG), phía sau thấp thoáng Hộp Nhạc Pha Lê đóng nắp trên bàn gỗ tối vương cánh hoa trắng. Nhấn _“Mở hộp nhạc 14/3”_ để tan kính vào Cảnh 1.
  2. **Cảnh 1 — 3 Nhịp Lên Dây Cót:** 3 nhịp (_Nhớ 14/2_ → _Thương 14/3_ → _Hẹn mai sau_). Mỗi nhịp xoay chìa khóa 1 vòng (`360°`), mở nắp bản lề (`0° → 30° → 95°`), quay bông hồng pha lê và thả làn sao lên trời (`4 + 5 + 5 = 14` sao).
  3. **Cảnh 2 — Chòm Trái Tim 14 Vì Sao Đối Xứng:** Camera lùi thu nhỏ hộp nhạc xuống bệ gỗ tối, mở ra chòm trái tim đối xứng gương (`1 hõm trên + 6 trái + 1 đỉnh dưới + 6 phải = 14`). Mỗi sao gắn cố định 1 lời nhắn (`star-01..star-14`), đếm tiến độ `0/14 → 14/14` không đếm trùng, mở đủ `14/14` tự bật **Lời kết đêm 14/3** đúng 1 lần.
- **Quy tắc thẩm mỹ bắt buộc:**
  - Tháng 3 là **mùa xuân** — **KHÔNG** dùng tuyết rơi, hoa băng mùa đông hay thiết kế 2 cánh cửa cũ.
  - **KHÔNG** triển khai tính năng photobooth hay kịch bản Trung thu từ các tài liệu kế thừa (`docs/frame-authoring-guide.md`, `localization.md`, `theme.md`, `deployment-guide.md`).
  - Dùng **chung 1 mẫu Hộp Nhạc Pha Lê** đồng bộ giữa Desktop và Mobile.

## 2. Stack & Kiến trúc tầng (khóa tự động bằng ESLint)

- **Stack:** Vite 8 + React 19 + TypeScript 6 (`strict`, `noUncheckedIndexedAccess`) + Three.js + CSS BEM + Vitest + Testing Library.
- **Chiều phụ thuộc (`eslint.config.js` tự động chặn vi phạm):**
  - `src/domain/`: TypeScript thuần — **cấm** import `react`, `react-dom`, `three`, `app`, `features`, `engine`, `content`, `shared`.
  - `src/content/`: Dữ liệu tiếng Việt bất biến (`ui.vi.ts`, `messages.vi.ts`) — chỉ import type từ `domain/`.
  - `src/shared/`: Token CSS (`tokens.css`), `config/`, `lib/`, `ui/` — **cấm** import tầng trên.
  - `src/engine/`: Toàn bộ WebGL/Three.js (`runtime/`, `assets/`, `music-box/`, `stars/`, `camera/`, `effects/`) — **cấm** import `react` hoặc `features/`.
  - `src/features/`: Giao diện theo từng tính năng (`home-entry/`, `windup-controls/`, `star-constellation/`, `message-dialog/`, `finale-letter/`) — **cấm** import `three`, `engine/`, `app/`, `content/`; nhận props & callback từ `app/`.
  - `src/app/`: Điều phối state machine, UI và `StoryEngineAdapter`.

## 3. Quy chuẩn CSS & Truy cập (A11y)

- CSS BEM chuẩn kiểm soát bởi `stylelint.config.js` (`block__element--modifier`), cấm selector ID, cấm `!important`, tối đa 3 compound selector.
- Vùng chạm tối thiểu `44 × 44` CSS px; hỗ trợ đầy đủ `Tab`, `Enter`, `Space`, `Escape`, `focus-trap`, `aria-live="polite"` và `prefers-reduced-motion` (cho cả CSS lẫn timeline 3D).
- Render toàn bộ lời nhắn dưới dạng text thuần — tuyệt đối không chèn HTML thô từ dữ liệu.

## 4. Quy trình tài nguyên 3D

- Master gốc từ Meshy lưu tại `.qa/models/` (bị `.gitignore`, không deploy).
- Script đóng gói bản đã phối màu có 4 khớp xoay cơ học chuẩn glTF 2.0 (nén texture PBR 2K/1K, giữ nguyên 100% hình khối/normal/tangent gốc): `node scripts/assets/build-textured-joints-glb.mjs`.
- Bản runtime đồng bộ đạt QA đặt tại `public/models/music-box/musicbox-split.glb` (gồm 4 node `musicbox_base`, `musicbox_lid`, `crystal_rose`, `windup_key` với trục bản lề, trục quay hoa và trục chìa cót đặt chính xác) và khai báo trong `public/assets-manifest.json`.
- Chữ `14 · 03` trên tấm plaque, mặt bàn gỗ tối (`ENV_CrystalTable`), cánh hoa trắng mùa xuân và bụi sao pha lê dựng trực tiếp bằng Three.js.

## 5. Lệnh kiểm tra & cập nhật bắt buộc trước khi kết thúc tác vụ

```bash
npm run check   # typecheck + lint + lint:css + format:check + test
npm run build   # Vite production build
npm run dev     # Chạy local dev server
```

- Khi hoàn thành thay đổi hoặc giai đoạn mới, cập nhật [CHANGELOG.md](CHANGELOG.md) theo ngày (`## YYYY-MM-DD`), luôn đặt **ngày mới nhất ở trên cùng**.

## 6. Tài liệu chuẩn cần đọc khi cần chi tiết

- [docs/README.md](docs/README.md) — Mục lục tổng quan
- [docs/product-requirements.md](docs/product-requirements.md) — Yêu cầu sản phẩm
- [docs/scene-design.md](docs/scene-design.md) — Storyboard & 14 lời nhắn mẫu
- [docs/technical-design.md](docs/technical-design.md) — State machine & kiến trúc engine
- [docs/implementation-plan.md](docs/implementation-plan.md) — Kế hoạch 6 giai đoạn & checklist task
- [docs/testing-strategy.md](docs/testing-strategy.md) — Tiêu chuẩn kiểm thử
