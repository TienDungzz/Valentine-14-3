# Cấu trúc thư mục — Valentine Trắng 14/3

## 1. Trạng thái và cây mục tiêu

Workspace đã khởi tạo nền tảng **Mốc 1** (`package.json`, cấu hình TS/Vite/ESLint/Stylelint/Prettier/Vitest, `src/domain/`, `src/content/`, `src/shared/`, `src/engine/types.ts`, `src/app/`). Các thư mục tính năng (`src/features/`) và bộ render 3D (`src/engine/*`) sẽ được tạo lần lượt từ Mốc 2 khi có mã nguồn thực — không tạo thư mục rỗng.

```text
Valentine-White/
├── docs/
│   ├── README.md
│   ├── product-requirements.md
│   ├── scene-design.md
│   ├── user-flows.md
│   ├── ui-ux-spec.md
│   ├── technical-design.md
│   ├── coding-standards.md
│   ├── folder-structure.md
│   ├── blender-workflow.md
│   ├── architecture-decisions.md
│   ├── performance-standards.md
│   ├── security-standards.md
│   ├── quality-checks.md
│   ├── implementation-plan.md
│   └── testing-strategy.md
├── art/                         # Nguồn biên tập (.blend, texture gốc, ảnh tham chiếu), không deploy
│   ├── music-box/               # Nguồn hộp nhạc, nắp, chìa khóa, bông hồng pha lê
│   ├── props/                   # Mẫu vì sao pha lê và chi tiết phụ (nếu có)
│   ├── scenes/                  # Bố cục tổng thể và camera tham khảo
│   └── references/              # Ảnh tham chiếu cho Meshy (style-ref-musicbox.jpg...) và giấy phép
├── scripts/
│   ├── blender/                 # Python bpy (nếu cần xử lý pivot/remesh/export)
│   └── assets/                  # Kiểm tra GLB/texture/manifest sau export
├── public/
│   ├── models/
│   │   ├── music-box/           # musicbox-base.glb, crystal-rose.glb, windup-key.glb, musicbox-lid.glb
│   │   └── props/               # white-star.glb (tùy chọn nếu không dựng procedural)
│   ├── textures/                # Texture vân gỗ tối, cánh hoa trắng, bản đồ ánh sáng (nếu dùng)
│   └── assets-manifest.json
├── src/
│   ├── main.tsx
│   ├── vite-env.d.ts
│   ├── app/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   └── model/               # Story controller: phối hợp domain state, UI và engine adapter
│   ├── content/
│   │   ├── messages.vi.ts       # 3 câu lên dây, 14 lời nhắn vì sao, 1 lời kết đặc biệt
│   │   ├── messages.vi.test.ts
│   │   └── ui.vi.ts             # Toàn bộ nhãn giao diện tiếng Việt
│   ├── domain/
│   │   ├── story/               # State machine thuần (Home kính pha lê, 3 nhịp, 14 sao, lời kết, reset)
│   │   └── messages/            # Schema, validation, ánh xạ starId → lời nhắn, tiến độ 0/14→14/14
│   ├── features/
│   │   ├── home-entry/          # Home Kính pha lê mờ (4 góc pha lê cắt cạnh, tan kính, tải/lỗi)
│   │   ├── windup-controls/     # Điều khiển 3 nhịp lên dây cót, chấm 0/3→3/3 và câu dẫn ngắn
│   │   ├── star-constellation/  # Lớp chọn 14 vì sao truy cập được, huy hiệu X/14, Xem lại/Lời kết
│   │   ├── message-dialog/      # Hộp thoại kính mờ tối đọc lời nhắn từng vì sao
│   │   └── finale-letter/       # Hộp thoại Lời kết đêm 14/3 (mở khóa ở 14/14)
│   ├── engine/
│   │   ├── types.ts             # Hợp đồng StoryEngineAdapter
│   │   ├── runtime/             # Render loop duy nhất, resize, pause/resume, dispose
│   │   ├── assets/              # Loader GLB/texture, cache và quản lý quyền sở hữu tài nguyên
│   │   ├── scenes/              # Lắp ghép không gian 3D đêm xuân thống nhất
│   │   ├── music-box/           # Hộp nhạc, plaque 14 · 03, chìa khóa xoay, nắp mở, bông hồng xoay
│   │   ├── stars/               # 14 vì sao trái tim đối xứng (1+6+1+6), bay lên và đường nối chòm sao
│   │   ├── camera/              # Camera responsive và timeline chuyển cảnh
│   │   └── effects/             # Mặt bàn gỗ tối phản chiếu, bụi sao pha lê, cánh hoa trắng mùa xuân
│   └── shared/
│       ├── ui/                  # Nút, loading, modal/dialog nền tảng
│       ├── lib/                 # Tiện ích thuần (prefers-reduced-motion, clamp, focus trap...)
│       ├── config/              # Hằng số thời lượng, số nhịp (3), số sao (14), preset hiệu năng
│       └── styles/              # Tokens màu 14/3, reset, global
├── tests/
│   ├── setup.ts
│   ├── integration/
│   └── e2e/
└── .qa/                         # Staging GLB từ Meshy (.qa/models/), preview QA; không deploy
```

## 2. Chiều phụ thuộc (khóa tự động bằng ESLint)

| Tầng | Được phụ thuộc | Trách nhiệm |
| --- | --- | --- |
| `app` | `features`, `engine`, `domain`, `content`, `shared` | Điều phối toàn trải nghiệm |
| `features` | `domain`, `shared` | UI/hành vi sản phẩm; nhận state/callback từ `app`, không gọi trực tiếp `engine` hay `content` |
| `engine` | `domain`, `shared/lib`, `shared/config`, `three` | Render và tài nguyên 3D, không import React/UI |
| `content` | Type từ `domain` | 3 câu dẫn, 14 lời nhắn, 1 lời kết và nhãn UI tĩnh |
| `domain` | Module thuần trong `domain` | Không biết DOM, React, Blender hay WebGL |
| `shared` | `shared` và thư viện ngoài | Thành phần chung, không import tầng trên |

Không tầng nào được import `app`. Các feature phối hợp thông qua `app` thay vì gọi chéo nhau. Mỗi module công bố API gọn qua `index.ts`; không deep import hoặc tạo phụ thuộc vòng.

## 3. Ranh giới cảnh và tài nguyên

- Hai cảnh là hai giai đoạn của **cùng một không gian 3D** (chung scene graph), giữ liên tục từ hộp nhạc lên chòm trái tim 14 vì sao đối xứng.
- `art/` chứa ảnh tham chiếu, `.blend` và texture nguồn. `.qa/models/` là nơi tiếp nhận các file `.glb` xuất thử từ Meshy Desktop / Blender để QA kích thước, pivot và vật liệu trực tiếp trên Three.js. `public/` chỉ chứa tài nguyên đã tối ưu và đạt QA.
- `public/assets-manifest.json` ghi ID, URL tương đối, nguồn tạo, tên node/pivot hợp đồng, dung lượng file và giấy phép. Không lưu đường dẫn máy cá nhân.

## 4. Test và dọn dẹp cấu trúc cũ

- Unit test đặt cạnh module thuần (`story-machine.test.ts`, `star-messages.test.ts`, `messages.vi.test.ts`). Integration test kiểm tra phối hợp state/UI/engine; E2E kiểm tra trọn luồng từ Home Kính Pha Lê → 3 nhịp → 14 sao → Lời kết → Xem lại.
- Không tạo module rỗng, không giữ tên từ dự án cũ như `frame-catalog`, `photo-library`, `capture-session`, `lantern-selection` hay `pick-wish`.
- Thư mục `art/characters/` cũ (đang trống) không thuộc phạm vi dự án Hộp Nhạc Pha Lê 14/3.
