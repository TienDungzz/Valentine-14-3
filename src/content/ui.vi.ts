export const UI_TEXT = {
  brandMark: '14 · 03',
  home: {
    eyebrow: 'Valentine Trắng — 14/3',
    title: 'Ba nhịp lên dây, mười bốn vì sao hồi đáp.',
    subtitle: 'Mở chiếc hộp nhạc pha lê để gửi lại những điều dịu dàng nhất sau ngày 14/2.',
    loading: 'Đang chuẩn bị hộp nhạc…',
    loadError: 'Chưa thể tải khung cảnh. Vui lòng thử lại.',
    cta: 'Mở hộp nhạc 14/3',
    retry: 'Thử lại',
    reducedMotion: 'Giảm chuyển động',
  },
  scene1: {
    windupButton: (nextStep: 1 | 2 | 3) => `Lên dây cót (${nextStep}/3)`,
    windingLabel: 'Đang lên dây…',
    progressLabel: (completed: number) => `Nhịp lên dây: ${completed}/3`,
  },
  scene2: {
    hint: 'Chạm vào từng vì sao trắng để mở lời hồi đáp',
    progressLabel: (opened: number) => `Đã mở: ${opened}/14`,
    starButtonUnopened: (order: number) => `Mở lời nhắn từ vì sao số ${order} — Chưa mở`,
    starButtonOpened: (order: number) => `Mở lại lời nhắn từ vì sao số ${order} — Đã mở`,
    reopenFinale: 'Đọc lại lời kết',
    replay: 'Xem lại',
  },
  dialog: {
    starHeading: (order: number) => `Vì sao số ${order}/14`,
    close: 'Đóng',
    messagesError: 'Chưa thể tải lời nhắn',
  },
} as const;
