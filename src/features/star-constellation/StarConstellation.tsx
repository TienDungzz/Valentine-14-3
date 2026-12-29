import { STAR_IDS, type StarId } from '@/domain/messages';
import { CrystalButton } from '@/shared/ui';
import './StarConstellation.css';

export interface StarScreenPosition {
  readonly id: StarId;
  readonly x: number;
  readonly y: number;
  readonly visible: boolean;
}

export interface StarConstellationCopy {
  readonly progressLabel: string;
  readonly hint: string;
  readonly constellationGroupLabel: string;
  readonly reopenFinale: string;
  readonly starButtonLabel: (order: number, opened: boolean) => string;
}

export interface StarConstellationProps {
  readonly projectedStars: readonly StarScreenPosition[];
  readonly openedStarIds: ReadonlySet<StarId>;
  readonly finaleUnlocked: boolean;
  readonly dialogOpen: boolean;
  readonly reducedMotion: boolean;
  readonly copy: StarConstellationCopy;
  readonly onOpenStar: (starId: StarId) => void;
  readonly onHighlightStar: (starId: StarId | null) => void;
  readonly onOpenFinale: () => void;
  readonly registerStarButton?: (starId: StarId, el: HTMLButtonElement | null) => void;
  readonly finaleTriggerRef?: React.RefObject<HTMLButtonElement | null>;
}

// Fallback normalized percentage heart positions when WebGL projection has not reported yet (e.g. JSDOM tests)
const FALLBACK_HEART_PCT: Readonly<Record<StarId, readonly [number, number]>> = {
  'star-01': [50, 29],
  'star-02': [42, 22],
  'star-03': [34, 28],
  'star-04': [31, 39],
  'star-05': [34, 50],
  'star-06': [39, 58],
  'star-07': [44, 64],
  'star-08': [50, 69],
  'star-09': [56, 64],
  'star-10': [61, 58],
  'star-11': [66, 50],
  'star-12': [69, 39],
  'star-13': [66, 28],
  'star-14': [58, 22],
};

export function StarConstellation({
  projectedStars,
  openedStarIds,
  finaleUnlocked,
  dialogOpen,
  reducedMotion,
  copy,
  onOpenStar,
  onHighlightStar,
  onOpenFinale,
  registerStarButton,
  finaleTriggerRef,
}: StarConstellationProps) {
  const projectedById = new Map<StarId, StarScreenPosition>();
  for (const point of projectedStars) {
    projectedById.set(point.id, point);
  }

  const hasOpenedAny = openedStarIds.size > 0;
  const badgeClassName = [
    'star-constellation__progress',
    finaleUnlocked ? 'star-constellation__progress--complete' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={
        reducedMotion
          ? 'star-constellation star-constellation--reduced-motion'
          : 'star-constellation'
      }
      aria-hidden={dialogOpen || undefined}
    >
      <header className="star-constellation__header">
        <div className="star-constellation__leading">
          <div className={badgeClassName} role="status" aria-live="polite">
            <span
              className={
                hasOpenedAny
                  ? 'star-constellation__badge-star star-constellation__badge-star--gold'
                  : 'star-constellation__badge-star'
              }
              aria-hidden="true"
            >
              ★
            </span>
            <span>{copy.progressLabel}</span>
          </div>

          {finaleUnlocked && (
            <CrystalButton
              ref={finaleTriggerRef}
              variant="windup"
              compact
              disabled={dialogOpen}
              onClick={onOpenFinale}
            >
              {`✦ ${copy.reopenFinale}`}
            </CrystalButton>
          )}
        </div>

        <p className="star-constellation__hint">{copy.hint}</p>

        <div className="star-constellation__spacer" aria-hidden="true" />
      </header>

      <div
        className="star-constellation__field"
        role="group"
        aria-label={copy.constellationGroupLabel}
      >
        {STAR_IDS.map((starId, index) => {
          const order = index + 1;
          const opened = openedStarIds.has(starId);
          const projected = projectedById.get(starId);
          const fallback = FALLBACK_HEART_PCT[starId];
          const isVisible = projected ? projected.visible : true;

          const style: React.CSSProperties = projected
            ? { left: `${projected.x}px`, top: `${projected.y}px` }
            : { left: `${fallback[0]}%`, top: `${fallback[1]}%` };

          const btnClassName = [
            'star-constellation__star',
            opened ? 'star-constellation__star--opened' : '',
            !isVisible ? 'star-constellation__star--hidden' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <button
              key={starId}
              ref={(el) => registerStarButton?.(starId, el)}
              type="button"
              className={btnClassName}
              style={style}
              disabled={dialogOpen || !isVisible}
              tabIndex={dialogOpen || !isVisible ? -1 : 0}
              aria-label={copy.starButtonLabel(order, opened)}
              aria-pressed={opened}
              onClick={() => onOpenStar(starId)}
              onMouseEnter={() => onHighlightStar(starId)}
              onMouseLeave={() => onHighlightStar(null)}
              onFocus={() => onHighlightStar(starId)}
              onBlur={() => onHighlightStar(null)}
            >
              <span className="star-constellation__star-ring" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
