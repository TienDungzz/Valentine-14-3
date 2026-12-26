# Cấu trúc thư mục — Valentine Trắng 14/3

## 1. Trạng thái và cây mục tiêu

Workspace hiện có `docs/` và `art/`. Cây thư mục dưới đây là cấu trúc mục tiêu khi khởi tạo ứng dụng, không xác nhận các file/runtime/script đã tồn tại. Chỉ tạo thư mục khi có nội dung thực.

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
├── art/                         # Nguồn biên tập (.blend, texture gốc), không deploy lên web
│   ├── music-box/               # Hộp nhạc pha lê, nắp bản lề, chìa khóa lên dây, bông hồng pha lê
│   ├── props/                   # Mẫu vì sao pha lê trắng và chi tiết trang trí
│   ├── environment/             # Mặt bàn/bệ tuyết và khung nền tham khảo
│   ├── scenes/                  # Bố cục tổng thể và camera tham khảo
│   └── references/              # Ảnh tham chiếu và ghi nhận bản quyền tài nguyên
├── scripts/
│   ├── blender/                 # Python bpy: build, validate, export
│   └── assets/                  # Kiểm tra GLB/texture/manifest, tối ưu sau export
├── public/
│   ├── models/
│   │   ├── music-box/
│   │   ├── props/
│   │   └── environment/
│   ├── textures/
│   └── assets-manifest.json
├── src/
│   ├── main.tsx
│   ├── app/
│   │   ├── App.tsx
│   │   └── model/               # Story controller: phối hợp domain state, UI và engine adapter
│   ├── content/
│   │   ├── messages.vi.ts       # 3 câu lên dây, 14 lời nhắn vì sao, 1 lời kết đặc biệt
│   │   └── ui.vi.ts             # Toàn bộ nhãn giao diện tiếng Việt
│   ├── domain/
│   │   ├── story/               # State machine thuần (home, 3 nhịp lên dây, 14 sao, lời kết, reset)
│   │   └── messages/            # Schema, validation, ánh xạ starId → lời nhắn, tính tiến độ 0/14→14/14
│   ├── features/
│   │   ├── home-entry/          # Home Hai cánh mở (14 · 03), trạng thái tải/lỗi
│   │   ├── windup-controls/     # Điều khiển 3 nhịp lên dây cót và câu dẫn ngắn
│   │   ├── star-constellation/  # Lớp chọn 14 vì sao truy cập được, bộ đếm X/14, nút Xem lại/Lời kết
│   │   ├── message-dialog/      # Hộp thoại đọc lời nhắn từng vì sao
│   │   └── finale-letter/       # Hộp thoại Lời kết đêm 14/3 (mở khóa ở 14/14)
│   ├── engine/
│   │   ├── runtime/             # Render loop duy nhất, resize, pause/resume, dispose
│   │   ├── assets/              # Loader, cache và quản lý quyền sở hữu tài nguyên
│   │   ├── scenes/              # Lắp ghép không gian 3D thống nhất
│   │   ├── music-box/           # Hộp nhạc, chìa khóa lên dây, nắp mở, bông hồng xoay
│   │   ├── stars/               # 14 vì sao định danh cố định, bay lên, trạng thái mở và đường chòm sao
│   │   ├── camera/              # Camera responsive và timeline chuyển cảnh
│   │   └── effects/             # Tuyết rơi, ánh sáng ấm, bụi pha lê, bầu trời đêm
│   └── shared/
│       ├── ui/                  # Nút, loading, modal/dialog nền tảng
│       ├── lib/                 # Tiện ích thuần (prefers-reduced-motion, clamp, focus trap...)
│       ├── config/              # Hằng số thời lượng, số nhịp (3), số sao (14), preset hiệu năng
│       └── styles/              # Tokens màu 14/3, reset, global, utilities
├── tests/
│   ├── integration/
│   ├── e2e/
│   └── fixtures/
└── .qa/                         # Preview, render QA, GLB staging; không deploy
```

## 2. Chiều phụ thuộc

| Tầng | Được phụ thuộc | Trách nhiệm |
| --- | --- | --- |
| `app` | `features`, `engine`, `domain`, `content`, `shared` | Điều phối toàn trải nghiệm |
| `features` | `domain`, `shared` | UI/hành vi sản phẩm; nhận state/callback từ `app`, không gọi trực tiếp `engine` |
| `engine` | `domain`, `shared/lib`, `shared/config`, thư viện 3D | Render và tài nguyên 3D, không import UI/React |
| `content` | Type từ `domain` | 3 câu dẫn, 14 lời nhắn, 1 lời kết và nhãn UI tĩnh |
| `domain` | Module thuần trong `domain` | Không biết DOM, React, Blender hay WebGL |
| `shared` | `shared` và thư viện ngoài | Thành phần chung, không import tầng trên |

Không tầng nào được import `app`. Các feature phối hợp thông qua `app` thay vì gọi chéo nhau. Mỗi module công bố API gọn qua `index.ts`; không deep import hoặc tạo phụ thuộc vòng.

## 3. Ranh giới cảnh và tài nguyên

- Hai cảnh là hai giai đoạn của **cùng một không gian 3D** (chung scene graph), giữ liên tục chuyển động từ hộp nhạc lên chòm 14 vì sao.
- `art/` chứa `.blend` và texture nguồn. `public/` chỉ chứa tài nguyên đã xuất/tối ưu và kiểm chứng trên runtime. `.qa/` chứa bản xuất thử và ảnh đối chiếu, không đưa vào artifact phát hành.
- `public/assets-manifest.json` ghi ID, URL tương đối, nguồn `.blend`, tên node/clip hợp đồng (`musicbox_lid`, `windup_key`, `centerpiece_pivot`, `white_star`), dung lượng file và thông tin giấy phép. Không lưu đường dẫn máy cá nhân.

## 4. Test và dọn dẹp cấu trúc cũ

- Unit test đặt cạnh module thuần (ví dụ `story-machine.test.ts`, `star-messages.test.ts`). Integration test kiểm tra phối hợp state/UI/engine; E2E kiểm tra trọn luồng từ Home → 3 nhịp → 14 sao → Lời kết → Xem lại.
- Không tạo module rỗng, không giữ tên từ dự án cũ như `frame-catalog`, `photo-library`, `capture-session`, `lantern-selection` hay `pick-wish`.
- Thư mục `art/characters/` hiện trống từ dự án cũ; có thể dọn bỏ hoặc không dùng tới trong phạm vi Hộp Nhạc Pha Lê 14/3.
