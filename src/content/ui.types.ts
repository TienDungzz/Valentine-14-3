export type Locale = 'vi' | 'en';

export interface UiTextCatalog {
  readonly documentTitle: string;
  readonly brandMark: string;
  readonly utility: {
    readonly languageGroupLabel: string;
    readonly viLabel: string;
    readonly enLabel: string;
    readonly soundLabel: string;
  };
  readonly home: {
    readonly eyebrow: string;
    readonly title: string;
    readonly subtitle: string;
    readonly loading: string;
    readonly loadError: string;
    readonly cta: string;
    readonly retry: string;
  };
  readonly scene1: {
    readonly windupButton: (nextStep: 1 | 2 | 3) => string;
    readonly windingLabel: string;
    readonly progressLabel: (completed: number) => string;
  };
  readonly scene2: {
    readonly hint: string;
    readonly progressLabel: (opened: number) => string;
    readonly constellationGroupLabel: string;
    readonly starButtonUnopened: (order: number) => string;
    readonly starButtonOpened: (order: number) => string;
    readonly reopenFinale: string;
    readonly replay: string;
  };
  readonly dialog: {
    readonly starHeading: (order: number) => string;
    readonly prevStar: string;
    readonly nextStar: string;
    readonly close: string;
    readonly messagesError: string;
  };
}
