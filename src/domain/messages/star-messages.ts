import {
  STAR_IDS,
  type ConstellationProgress,
  type MessagesCatalog,
  type StarId,
  type StarMessage,
  type WindupCaption,
  type WindupStep,
} from './types';

export interface CatalogValidationResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
}

const EXPECTED_WINDUP_STEPS: readonly WindupStep[] = [1, 2, 3];

export function isStarId(value: string): value is StarId {
  return (STAR_IDS as readonly string[]).includes(value);
}

export function validateMessagesCatalog(catalog: MessagesCatalog): CatalogValidationResult {
  const errors: string[] = [];

  if (catalog.windupCaptions.length !== EXPECTED_WINDUP_STEPS.length) {
    errors.push(`windupCaptions must contain exactly ${EXPECTED_WINDUP_STEPS.length} items.`);
  } else {
    const seenSteps = new Set<number>();
    for (const caption of catalog.windupCaptions) {
      if (seenSteps.has(caption.step)) {
        errors.push(`Duplicate windup step: ${caption.step}.`);
      }
      seenSteps.add(caption.step);
      if (caption.label.trim().length === 0 || caption.text.trim().length === 0) {
        errors.push(`Windup step ${caption.step} must have non-empty label and text.`);
      }
    }
  }

  if (catalog.starMessages.length !== STAR_IDS.length) {
    errors.push(`starMessages must contain exactly ${STAR_IDS.length} items.`);
  }

  const seenStarIds = new Set<string>();
  const seenOrders = new Set<number>();
  for (const item of catalog.starMessages) {
    if (!isStarId(item.id)) {
      errors.push(`Invalid star id: ${item.id}.`);
    }
    if (seenStarIds.has(item.id)) {
      errors.push(`Duplicate star id: ${item.id}.`);
    }
    seenStarIds.add(item.id);

    if (item.order < 1 || item.order > STAR_IDS.length || seenOrders.has(item.order)) {
      errors.push(`Invalid or duplicate star order: ${item.order}.`);
    }
    seenOrders.add(item.order);

    if (item.title.trim().length === 0 || item.text.trim().length === 0) {
      errors.push(`Star ${item.id} must have non-empty title and text.`);
    }
  }

  const { finaleMessage } = catalog;
  if (finaleMessage.title.trim().length === 0) {
    errors.push('finaleMessage.title must not be empty.');
  }
  if (
    finaleMessage.paragraphs.length === 0 ||
    finaleMessage.paragraphs.some((paragraph) => paragraph.trim().length === 0)
  ) {
    errors.push('finaleMessage.paragraphs must contain non-empty entries.');
  }
  if (finaleMessage.signature.trim().length === 0) {
    errors.push('finaleMessage.signature must not be empty.');
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

export function getStarMessageById(
  catalog: MessagesCatalog,
  starId: StarId,
): StarMessage | undefined {
  return catalog.starMessages.find((item) => item.id === starId);
}

export function getWindupCaption(
  catalog: MessagesCatalog,
  step: WindupStep,
): WindupCaption | undefined {
  return catalog.windupCaptions.find((item) => item.step === step);
}

export function getConstellationProgress(
  openedStarIds: ReadonlySet<StarId>,
): ConstellationProgress {
  const openedCount = Math.min(openedStarIds.size, STAR_IDS.length);
  return {
    openedCount,
    totalCount: STAR_IDS.length,
    isComplete: openedCount === STAR_IDS.length,
  };
}
