import type { ButtonHTMLAttributes, Ref } from 'react';
import './CrystalButton.css';

export type CrystalButtonVariant = 'primary' | 'windup' | 'ghost';

export interface CrystalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: CrystalButtonVariant;
  readonly compact?: boolean;
  readonly active?: boolean;
  readonly ref?: Ref<HTMLButtonElement>;
}

export function CrystalButton({
  variant = 'ghost',
  compact = false,
  active = false,
  className,
  type = 'button',
  children,
  ref,
  ...rest
}: CrystalButtonProps) {
  const classes = [
    'crystal-button',
    `crystal-button--${variant}`,
    compact ? 'crystal-button--compact' : '',
    active ? 'crystal-button--active' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button ref={ref} type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
