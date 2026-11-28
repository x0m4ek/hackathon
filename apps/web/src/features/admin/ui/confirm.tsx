'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { dialogClass } from '@/components/ui';
import { Button, Field, TextInput } from './primitives';

interface ConfirmOptions {
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  tone?: 'danger' | 'default';
  /** When set, the user must type this text to enable the confirm button. */
  typeToConfirm?: string;
}
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [typed, setTyped] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setTyped('');
        setPending({ ...options, resolve });
      }),
    [],
  );

  useEffect(() => {
    if (pending && !dialog.current?.open) dialog.current?.showModal();
  }, [pending]);

  const close = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
    dialog.current?.close();
  };
  const blocked = Boolean(pending?.typeToConfirm) && typed !== pending?.typeToConfirm;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog ref={dialog} onCancel={() => close(false)} className={`${dialogClass} max-w-md`}>
        {pending && (
          <form
            className="space-y-4 p-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (!blocked) close(true);
            }}
          >
            <h2 className="text-xl font-extrabold tracking-[-0.02em]">{pending.title}</h2>
            {pending.body && (
              <div className="text-sm leading-relaxed text-ink-2">{pending.body}</div>
            )}
            {pending.typeToConfirm && (
              <Field label={`Type “${pending.typeToConfirm}” to confirm`}>
                {(id) => (
                  <TextInput
                    id={id}
                    autoComplete="off"
                    spellCheck={false}
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                  />
                )}
              </Field>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <Button onClick={() => close(false)}>Cancel</Button>
              <Button
                type="submit"
                variant={pending.tone === 'danger' ? 'danger-solid' : 'primary'}
                disabled={blocked}
              >
                {pending.confirmLabel ?? 'Confirm'}
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return confirm;
}
