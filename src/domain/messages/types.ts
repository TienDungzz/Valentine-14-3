export const STAR_IDS = [
  'star-01',
  'star-02',
  'star-03',
  'star-04',
  'star-05',
  'star-06',
  'star-07',
  'star-08',
  'star-09',
  'star-10',
  'star-11',
  'star-12',
  'star-13',
  'star-14',
] as const;

export type StarId = (typeof STAR_IDS)[number];

export type WindupStep = 1 | 2 | 3;

export interface WindupCaption {
  readonly step: WindupStep;
  readonly label: string;
  readonly text: string;
}

export interface StarMessage {
  readonly id: StarId;
  readonly order: number;
  readonly title: string;
  readonly text: string;
}

export interface FinaleMessage {
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly signature: string;
}

export interface MessagesCatalog {
  readonly windupCaptions: readonly WindupCaption[];
  readonly starMessages: readonly StarMessage[];
  readonly finaleMessage: FinaleMessage;
}

export interface ConstellationProgress {
  readonly openedCount: number;
  readonly totalCount: number;
  readonly isComplete: boolean;
}
