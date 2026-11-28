'use client';

import { Info, X } from 'lucide-react';
import {
  type ButtonSize,
  type ButtonVariant,
  buttonClass,
  cardClass,
  controlClass,
  dialogClass,
  hintClass,
  iconButtonClass,
  labelClass,
} from '@/components/ui';
import { useBackdropClose } from '@/lib/use-backdrop-close';
import { createPortal } from 'react-dom';
import { describeError } from '@/lib/api';
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

/** Covers default · hover · focus-visible · active · disabled · loading. */
export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  className = '',
  children,
  disabled,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${buttonClass(variant, size)} ${className}`}
    >
      {loading && (
        <span
          className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      )}
      {children}
    </button>
  );
}

/**
 * Label + control + hint. Uses the browser's own constraint checks (`required`, `pattern`, `min`…):
 * on a failed submit the native bubble is replaced by a red border and a message under the field,
 * which clears as soon as the value becomes valid.
 */
export function Field({
  label,
  hint,
  tip,
  children,
}: {
  label: string;
  hint?: string;
  /** Short explanation in a hover/focus tooltip next to the label. */
  tip?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  const [error, setError] = useState('');

  useEffect(() => {
    const el = document.getElementById(id);
    if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return;
    const onInvalid = (e: Event) => {
      e.preventDefault();
      el.setAttribute('aria-invalid', 'true');
      setError(el.validity.valueMissing ? 'This field is required' : el.validationMessage);
      if (el.form?.querySelector(':invalid') === el) el.focus();
    };
    // Any input in the form re-checks after React renders, so values set from code (a slug
    // derived from the name) clear their error too.
    const onInput = () =>
      requestAnimationFrame(() => {
        // validity.valid, not checkValidity(): the latter fires `invalid` and would steal focus.
        if (!el.validity.valid) return;
        el.removeAttribute('aria-invalid');
        setError('');
      });
    const scope = el.form ?? el;
    el.addEventListener('invalid', onInvalid);
    scope.addEventListener('input', onInput);
    return () => {
      el.removeEventListener('invalid', onInvalid);
      scope.removeEventListener('input', onInput);
    };
  }, [id]);

  return (
    <div className="space-y-2">
      <FieldLabel htmlFor={id} label={label} tip={tip} />
      {children(id)}
      {error ? (
        <p id={`${id}-error`} className="text-[13px] font-semibold text-danger" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className={hintClass}>{hint}</p>
      )}
    </div>
  );
}

/** Label row shared by every field: the label plus an optional ⓘ tooltip. */
export function FieldLabel({
  htmlFor,
  label,
  tip,
}: {
  htmlFor?: string;
  label: string;
  tip?: string;
}) {
  return (
    <div className="flex items-center gap-1.5">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>
          {label}
        </label>
      ) : (
        <p className={labelClass}>{label}</p>
      )}
      {tip && <Tip text={tip} />}
    </div>
  );
}

/**
 * Minimal tooltip: an info dot that shows a dark bubble on hover or keyboard focus. The bubble is
 * fixed-positioned and clamped to the viewport, so modal edges and scroll areas never clip it.
 */
export function Tip({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; host: Element }>();
  const show = () => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.min(256, window.innerWidth - 16);
    setPos({
      left: Math.max(8, Math.min(r.left - 4, window.innerWidth - width - 8)),
      top: r.bottom + 6,
      host: el.closest('dialog') ?? document.body,
    });
  };
  const hide = () => setPos(undefined);
  return (
    <>
      <span
        ref={ref}
        tabIndex={0}
        role="img"
        aria-label={text}
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
        className="grid size-4 cursor-help place-items-center rounded-full text-ink-3 transition-colors hover:text-ink focus-visible:text-ink"
      >
        <Info className="size-3.5" aria-hidden />
      </span>
      {pos &&
        createPortal(
          <span
            role="tooltip"
            style={{ left: pos.left, top: pos.top }}
            className="select-pop pointer-events-none fixed z-[1001] w-max max-w-[min(16rem,calc(100vw-16px))] rounded-[8px] bg-ink px-2.5 py-1.5 text-xs leading-snug font-medium text-bg shadow-lg"
          >
            {text}
          </span>,
          pos.host,
        )}
    </>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`h-11 ${controlClass} ${props.className ?? ''}`} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      rows={3}
      {...props}
      className={`block py-2.5 ${controlClass} ${props.className ?? ''}`}
    />
  );
}

export function Card({
  title,
  actions,
  children,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${cardClass} min-w-0 p-5 sm:p-6`}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold tracking-[-0.01em]">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function ErrorNote({ error }: { error: unknown }) {
  if (!error) return null;
  const lines = describeError(error);
  return (
    <div
      role="alert"
      className="rounded-sm border-[1.5px] border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
    >
      {lines.length === 1 ? (
        <p>{lines[0]}</p>
      ) : (
        <ul className="list-disc space-y-0.5 pl-4">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Native <dialog> modal: focus trap, Esc and backdrop come for free. */
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdrop = useBackdropClose(ref, open, onClose);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} {...backdrop} className={dialogClass}>
      <div className="max-h-[85dvh] overflow-y-auto p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 className="text-xl font-extrabold tracking-[-0.02em]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className={`-m-2 ${iconButtonClass}`}
            aria-label="Close"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {open && children}
      </div>
    </dialog>
  );
}
