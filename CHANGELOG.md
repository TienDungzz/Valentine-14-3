# Changelog

Mọi thay đổi đáng chú ý của dự án **Valentine Trắng 14/3 — Hộp Nhạc Pha Lê** được ghi nhận tại đây theo chuẩn [Keep a Changelog](https://keepachangelog.com/vi/1.1.0/).

## [Unreleased]

### Planned

- **Giai đoạn 2:** Engine Three.js (`runtime/`, `assets/`, `music-box/`, `effects/`, `camera/`) lắp ghép 3 file `.glb` thật, nắp pha lê bản lề, plaque `14 · 03` và bàn đêm xuân.
- **Giai đoạn 3:** Màn hình Home **Kính pha lê mờ (`14 · 03`)** và điều phối `app/model`.
- **Giai đoạn 4:** Hoạt cảnh 3 nhịp lên dây thả `4 + 5 + 5 = 14` vì sao và chuyển camera liền mạch.
- **Giai đoạn 5:** Chòm trái tim 14 vì sao đối xứng gương (`1 + 6 + 1 + 6`), `MessageDialog`, `FinaleLetter` và **“Xem lại”**.
- **Giai đoạn 6:** Kiểm thử responsive/A11y/hiệu năng toàn diện và đóng gói phát hành.

## [0.1.0] - 2026-12-28 — Giai đoạn 1: Nền tảng, Tài nguyên 3D & Domain lõi

### Added

- Bộ 15 tài liệu đặc tả đồng bộ trong `docs/` cho trải nghiệm **Valentine Trắng 14/3 — Hộp Nhạc Pha Lê Đêm Xuân** kèm kế hoạch chi tiết 6 giai đoạn (35 task) trong `docs/implementation-plan.md`.
- Khung ứng dụng **Vite 8 + React + TypeScript 6 strict + Three.js + CSS BEM** với tách biệt `tsconfig.app.json` và `tsconfig.node.json`.
- Hệ thống rào chắn chất lượng tự động: ESLint 9 (`jsx-a11y` + khóa ranh giới tầng kiến trúc), Stylelint BEM, Prettier và Vitest + Testing Library.
- Logic thuần `src/domain/messages/` (validation & tra cứu 1–1 cho `star-01..star-14`) và `src/domain/story/` (state machine đầy đủ cho `homeLoading → homeReady → revealingCrystal → scene1Ready → winding (1..3) → transitioning → scene2Ready`, chống đếm trùng, mở khóa Lời kết 14/14 và Reset) cùng 10 unit test.
- Bộ nội dung tiếng Việt `src/content/messages.vi.ts` (3 câu dẫn, 14 lời nhắn, 1 lời kết) và `src/content/ui.vi.ts`.
- Bộ 12 ảnh tham chiếu Multi-view 4 góc trong `art/references/` (`musicbox-base`, `crystal-rose`, `windup-key`).
- Script tối ưu GLB `scripts/assets/optimize-glb.ps1` và 3 model runtime tối ưu (`125.2 MB → 4.05 MB`) tại `public/models/music-box/` kèm `public/assets-manifest.json`.
- Thêm `AGENTS.md` và `CHANGELOG.md`.
