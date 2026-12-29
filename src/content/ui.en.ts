import type { UiTextCatalog } from './ui.types';

export const UI_TEXT_EN: UiTextCatalog = {
  documentTitle: 'White Valentine 14/3 — Crystal Music Box',
  brandMark: '14 · 03',
  utility: {
    languageGroupLabel: 'Choose language',
    viLabel: 'VI — Vietnamese',
    enLabel: 'EN — English',
    soundLabel: 'Music box sound',
  },
  home: {
    eyebrow: 'White Valentine — March 14',
    title: 'Three gentle winds,\nfourteen white stars in reply.',
    subtitle: 'Touch softly to part the crystal glass and awaken the March 14 music box.',
    loading: 'Preparing the music box…',
    loadError: 'Unable to load the scene right now. Please try again.',
    cta: 'Open the 14/3 music box',
    retry: 'Try again',
  },
  scene1: {
    windupButton: (nextStep: 1 | 2 | 3) => `Wind the key (${nextStep}/3)`,
    windingLabel: 'Winding…',
    progressLabel: (completed: number) => `Wind-up progress: ${completed}/3`,
  },
  scene2: {
    hint: 'Tap each white star to reveal its reply',
    progressLabel: (opened: number) => `Opened: ${opened}/14`,
    constellationGroupLabel: 'Fourteen-star heart constellation',
    starButtonUnopened: (order: number) => `Open message from star ${order} — Unopened`,
    starButtonOpened: (order: number) => `Reopen message from star ${order} — Opened`,
    reopenFinale: 'Read finale again',
    replay: 'Replay',
  },
  dialog: {
    starHeading: (order: number) => `Star ${order}/14`,
    prevStar: 'Prev',
    nextStar: 'Next',
    close: 'Close',
    messagesError: 'Unable to load messages',
  },
};
