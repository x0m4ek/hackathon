'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { dialogClass, iconButtonClass } from '@/components/ui';
import { useBackdropClose } from '@/lib/use-backdrop-close';

/** Centered modal for create/edit forms. Native <dialog> for focus + Esc; the body scrolls, header stays. */
export function SidePanel({
  open,
  onClose,
  title,
  description,
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  /** Room for two columns (e.g. a form next to its preview). */
  wide?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const backdrop = useBackdropClose(ref, open, onClose);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Start on the body, not the close button (which would show a focus ring).
      body.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      {...backdrop}
      className={`${dialogClass} max-h-[calc(100dvh-2rem)] max-w-none overflow-clip ${wide ? 'sm:w-[min(100%-2rem,76rem)]' : 'sm:w-[min(100%-2rem,40rem)]'}`}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-xl font-extrabold tracking-[-0.02em]">{title}</h2>
            {description && <p className="mt-1 text-sm text-ink-3">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`-m-2 ${iconButtonClass}`}
            aria-label="Close"
          >
            <X className="size-5" aria-hidden />
          </button>
        </header>
        <div
          ref={body}
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-y-auto px-6 py-5 outline-none"
        >
          {open && children}
        </div>
      </div>
    </dialog>
  );
}
