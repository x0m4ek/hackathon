'use client';

import { type Locale, UserAuthResult } from '@eventloop/shared';
import { useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import {
  type FormEvent,
  type InputHTMLAttributes,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  buttonClass,
  controlClass,
  dialogClass,
  iconButtonClass,
  labelClass,
  segmentClass,
  segmentTrackClass,
} from '@/components/ui';
import { ApiError, api, describeError } from '@/lib/api';
import { fieldIssues } from '@/lib/name';
import { useBackdropClose } from '@/lib/use-backdrop-close';
import { setUserSession, whenSessionKnown } from '@/lib/user-session';
import { NameField } from './name-field';
import { ME } from './use-user';

type Done = () => void;
let opener: ((onDone?: Done) => void) | null = null;
// A request made before the dialog mounted (e.g. a check-in link on first paint) waits here.
let queued: { onDone?: Done } | null = null;

/** Opens the sign-in modal (mounted once in Providers); `onDone` runs after a successful sign-in. */
export function openAuth(onDone?: Done): void {
  if (opener) opener(onDone);
  else queued = { onDone };
}

/** Runs `action` once signed in: right away for a live session, otherwise after the user signs in. */
export function requireUser(action: Done): void {
  void whenSessionKnown().then((signedIn) => (signedIn ? action() : openAuth(action)));
}

const NAME_FIELDS = ['firstName', 'lastName'] as const;

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export function AuthDialog() {
  const t = useTranslations('account');
  const locale = useLocale() as Locale;
  const ref = useRef<HTMLDialogElement>(null);
  const onDone = useRef<Done | undefined>(undefined);
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'signIn' | 'signUp'>('signIn');
  const [error, setError] = useState<string[] | null>(null);
  const [nameErrors, setNameErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const backdrop = useBackdropClose(ref, open, () => setOpen(false));

  useEffect(() => {
    opener = (done) => {
      onDone.current = done;
      setError(null);
      setOpen(true);
    };
    if (queued) {
      opener(queued.onDone);
      queued = null;
    }
    return () => {
      opener = null;
    };
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (open && dialog && !dialog.open) dialog.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  const finish = (result: UserAuthResult) => {
    setUserSession(result.user);
    client.removeQueries({ queryKey: ME });
    setOpen(false);
    const done = onDone.current;
    onDone.current = undefined;
    done?.();
  };

  const explain = (e: unknown): string[] => {
    const code = e instanceof ApiError ? e.code : '';
    if (code === 'EMAIL_TAKEN') return [t('errors.emailTaken')];
    if (code === 'INVALID_CREDENTIALS') return [t('errors.invalidCredentials')];
    if (code === 'NETWORK_ERROR') return [t('errors.network')];
    return describeError(e);
  };

  const run = async (request: () => Promise<UserAuthResult>) => {
    setBusy(true);
    setError(null);
    setNameErrors({});
    try {
      finish(await request());
    } catch (e) {
      // Name problems go under their field; the rest in the box above the button.
      const byField = fieldIssues(e, NAME_FIELDS);
      setNameErrors(byField);
      const onlyNames =
        Object.keys(byField).length > 0 &&
        e instanceof ApiError &&
        e.issues.every((i) => String(i.path.at(-1)) in byField);
      setError(onlyNames ? null : explain(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    void run(() =>
      mode === 'signIn'
        ? api('/auth/login', {
            method: 'POST',
            body: { email: f.email, password: f.password },
            schema: UserAuthResult,
          })
        : api('/auth/register', {
            method: 'POST',
            body: {
              email: f.email,
              password: f.password,
              firstName: f.firstName,
              lastName: f.lastName ?? '',
              locale,
              marketingOptIn: f.marketingOptIn === 'on',
            },
            schema: UserAuthResult,
          }),
    );
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="auth-title"
      onClose={() => setOpen(false)}
      {...backdrop}
      className={`${dialogClass} max-w-md`}
    >
      {open && (
        <div className="max-h-[90dvh] overflow-y-auto p-6 sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id="auth-title" className="text-2xl font-extrabold tracking-[-0.03em]">
                {mode === 'signIn' ? t('signInTitle') : t('signUpTitle')}
              </h2>
              <p className="mt-1 text-sm font-medium text-ink-3">{t('authLead')}</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className={`-m-2 ${iconButtonClass}`}
              aria-label={t('close')}
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>

          <div className={`${segmentTrackClass} mb-5`} role="tablist">
            {(['signIn', 'signUp'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className={`flex-1 justify-center ${segmentClass(mode === m)}`}
              >
                {m === 'signIn' ? t('signIn') : t('signUp')}
              </button>
            ))}
          </div>

          {GOOGLE_CLIENT_ID && (
            <>
              <GoogleButton
                clientId={GOOGLE_CLIENT_ID}
                onCredential={(credential) =>
                  void run(() =>
                    api('/auth/google', {
                      method: 'POST',
                      body: { credential },
                      schema: UserAuthResult,
                    }),
                  )
                }
              />
              <p className="my-4 flex items-center gap-3 font-mono text-[11px] font-bold tracking-[0.06em] text-ink-3 uppercase before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
                {t('or')}
              </p>
            </>
          )}

          <form key={mode} onSubmit={submit} className="space-y-4">
            {mode === 'signUp' && (
              <div className="grid grid-cols-2 gap-3">
                <NameField
                  name="firstName"
                  label={t('firstName')}
                  autoComplete="given-name"
                  required
                  serverError={nameErrors.firstName}
                />
                <NameField
                  name="lastName"
                  label={t('lastName')}
                  autoComplete="family-name"
                  serverError={nameErrors.lastName}
                />
              </div>
            )}
            <TextField name="email" type="email" label={t('email')} autoComplete="email" required />
            <TextField
              name="password"
              type="password"
              label={t('password')}
              autoComplete={mode === 'signIn' ? 'current-password' : 'new-password'}
              minLength={mode === 'signUp' ? 8 : undefined}
              hint={mode === 'signUp' ? t('passwordHint') : undefined}
              required
            />
            {mode === 'signUp' && (
              <label className="flex cursor-pointer items-start gap-2.5 text-sm font-medium text-ink-2">
                <input
                  type="checkbox"
                  name="marketingOptIn"
                  className="mt-0.5 size-4 shrink-0 cursor-pointer accent-accent"
                />
                {t('marketingOptIn')}
              </label>
            )}
            {error && (
              <div
                role="alert"
                className="rounded-sm border-[1.5px] border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
              >
                {error.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            )}
            <button
              type="submit"
              disabled={busy}
              aria-busy={busy || undefined}
              className={`w-full ${buttonClass('primary', 'lg')}`}
            >
              {busy && (
                <span
                  className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden
                />
              )}
              {mode === 'signIn' ? t('signIn') : t('createAccount')}
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}

function TextField({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input id={id} {...props} className={`h-11 ${controlClass}`} />
      {hint && <p className="text-[13px] font-medium text-ink-3">{hint}</p>}
    </div>
  );
}

interface GoogleId {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let gisScript: Promise<void> | null = null;
function loadGis(): Promise<void> {
  gisScript ??= new Promise((resolve, reject) => {
    const s = Object.assign(document.createElement('script'), {
      src: 'https://accounts.google.com/gsi/client',
      async: true,
      onload: () => resolve(),
      onerror: () => {
        gisScript = null;
        reject(new Error('GIS failed to load'));
      },
    });
    document.head.append(s);
  });
  return gisScript;
}

/** Google Identity Services' own "Continue with Google" button; it hands back an ID token. */
function GoogleButton({
  clientId,
  onCredential,
}: {
  clientId: string;
  onCredential: (credential: string) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const callback = useRef(onCredential);
  useEffect(() => {
    callback.current = onCredential;
  });
  useEffect(() => {
    let cancelled = false;
    loadGis()
      .then(() => {
        const gid = window.google?.accounts.id;
        if (cancelled || !gid || !el.current) return;
        gid.initialize({ client_id: clientId, callback: (r) => callback.current(r.credential) });
        gid.renderButton(el.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: el.current.clientWidth || 320,
          locale,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [clientId, locale]);
  return <div ref={el} className="flex min-h-11 w-full justify-center" />;
}
