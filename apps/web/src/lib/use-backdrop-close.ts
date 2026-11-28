'use client';

import { type MouseEvent, type RefObject, useEffect, useRef } from 'react';

/**
 * Props for a native <dialog>: a click on the backdrop closes it, unless the user has typed or
 * changed anything inside since it opened (then only Cancel / ✕ / Esc close it, so nothing is
 * lost). A drag that starts inside and ends on the backdrop (selecting text) does not count.
 */
export function useBackdropClose(
  ref: RefObject<HTMLDialogElement | null>,
  open: boolean,
  onClose: () => void,
) {
  const dirty = useRef(false);
  const downOnBackdrop = useRef(false);
  useEffect(() => {
    if (open) dirty.current = false;
  }, [open]);
  const markDirty = () => {
    dirty.current = true;
  };
  return {
    onInput: markDirty,
    onChange: markDirty,
    onMouseDown: (e: MouseEvent) => {
      downOnBackdrop.current = e.target === ref.current;
    },
    onClick: (e: MouseEvent) => {
      if (e.target === ref.current && downOnBackdrop.current && !dirty.current) onClose();
    },
  };
}
