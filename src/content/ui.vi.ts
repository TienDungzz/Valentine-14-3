import type { UiTextCatalog } from './ui.types';

export const UI_TEXT_VI: UiTextCatalog = {
  documentTitle: 'Valentine Trắng 14/3 — Hộp Nhạc Pha Lê',
  brandMark: '14 · 03',
  utility: {
    languageGroupLabel: 'Chọn ngôn ngữ',
    viLabel: 'VI — Tiếng Việt',
    enLabel: 'EN — Tiếng Anh',
    soundLabel: 'Âm thanh hộp nhạc',
  },
  home: {
    eyebrow: 'Valentine Trắng — 14/3',
    title: 'Ba nhịp lên dây,\nmười bốn vì sao hồi đáp.',
    subtitle: 'Chạm nhẹ để mở lớp kính pha lê, đánh thức hộp nhạc đêm 14/3.',
    loading: 'Đang chuẩn bị hộp nhạc…',
    loadError: 'Chưa thể tải khung cảnh. Vui lòng thử lại.',
    cta: 'Mở hộp nhạc 14/3',
    retry: 'Thử lại',
  },
  scene1: {
    windupButton: (nextStep: 1 | 2 | 3) => `Lên dây cót (${nextStep}/3)`,
    windingLabel: 'Đang lên dây…',
    progressLabel: (completed: number) => `Nhịp lên dây: ${completed}/3`,
  },
  scene2: {
    hint: 'Chạm vào từng vì sao trắng để mở lời hồi đáp',
    progressLabel: (opened: number) => `Đã mở: ${opened}/14`,
    constellationGroupLabel: 'Chòm sao trái tim 14 vì sao',
    starButtonUnopened: (order: number) => `Mở lời nhắn từ vì sao số ${order} — Chưa mở`,
    starButtonOpened: (order: number) => `Mở lại lời nhắn từ vì sao số ${order} — Đã mở`,
    reopenFinale: 'Đọc lại lời kết',
    replay: 'Xem lại',
  },
  dialog: {
    starHeading: (order: number) => `Vì sao số ${order}/14`,
    prevStar: 'Trước',
    nextStar: 'Tiếp',
    close: 'Đóng',
    messagesError: 'Chưa thể tải lời nhắn',
  },
};

export const UI_TEXT = UI_TEXT_VI;
