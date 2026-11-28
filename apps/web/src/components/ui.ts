/**
 * LinkUp control styles (brand book §07–08), shared by the public app and the admin panel.
 * Strings, not components, so a <Link> can look like a button too.
 */

export type ButtonVariant = 'primary' | 'now' | 'secondary' | 'ghost' | 'danger' | 'danger-solid';
export type ButtonSize = 'sm' | 'md' | 'lg';

const buttonBase =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full border-[1.5px] font-bold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-[120ms] ease-out active:scale-[0.98] disabled:pointer-events-none aria-disabled:pointer-events-none';

const buttonVariants: Record<ButtonVariant, string> = {
  /** Green, ink text. One per screen. */
  primary:
    'border-transparent bg-accent text-on-accent hover:brightness-95 disabled:bg-surface-2 disabled:text-ink-3',
  /** The one action tied to right now. Never next to a primary. */
  now: 'border-on-lime bg-lime text-on-lime hover:brightness-105 disabled:border-transparent disabled:bg-surface-2 disabled:text-ink-3',
  secondary:
    'border-field bg-card text-ink hover:border-ink hover:bg-surface disabled:border-line disabled:text-ink-3',
  ghost: 'border-transparent text-ink hover:bg-surface disabled:text-ink-3',
  danger: 'border-transparent text-danger hover:bg-danger-soft disabled:text-ink-3',
  'danger-solid':
    'border-transparent bg-danger text-white hover:bg-danger/90 disabled:bg-surface-2 disabled:text-ink-3',
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-[15px]',
  lg: 'h-12 px-6 text-[15px]',
};

export function buttonClass(variant: ButtonVariant = 'secondary', size: ButtonSize = 'md') {
  return `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]}`;
}

/** Round icon-only button (close, menu, dismiss). */
export const iconButtonClass =
  'grid size-10 shrink-0 place-items-center rounded-full text-ink-3 transition-colors duration-[120ms] hover:bg-surface hover:text-ink';

/** Text field / select / textarea: label above, darker edge on hover, thicker red edge on error. */
export const controlClass =
  'w-full rounded-sm border-[1.5px] border-field bg-card px-3.5 text-[15px] font-medium text-ink placeholder:text-ink-3 transition-colors duration-[120ms] hover:border-ink focus-visible:border-ink aria-invalid:border-danger aria-invalid:focus-visible:border-danger disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-2 disabled:text-ink-3';

export const labelClass = 'block text-sm font-bold text-ink';
export const hintClass = 'text-[13px] font-medium text-ink-3';

/** Filter chip. Selected turns pale green with a green edge. */
export function chipClass(selected: boolean) {
  return `inline-flex h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-4 text-sm font-bold transition-colors duration-[120ms] ${
    selected
      ? 'border-accent bg-accent-soft text-ink'
      : 'border-line bg-card text-ink-2 hover:border-field hover:text-ink'
  }`;
}

/** Segmented control (tabs inside a pill track). */
export const segmentTrackClass = 'flex rounded-full border-[1.5px] border-line bg-card p-1';
export function segmentClass(selected: boolean) {
  return `inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition-colors duration-[120ms] ${
    selected ? 'bg-accent text-on-accent' : 'text-ink-3 hover:text-ink'
  }`;
}

/** White card on Paper. */
export const cardClass = 'rounded-md border-[1.5px] border-line bg-card';

/** Modal surface for native <dialog>. Animation lives in globals.css. */
export const dialogClass =
  'm-auto w-[min(100%-2rem,36rem)] rounded-lg border-[1.5px] border-line bg-card p-0 text-ink shadow-2xl shadow-shadow';
