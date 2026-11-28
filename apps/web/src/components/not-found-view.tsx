import { ArrowLeft, CalendarDays, QrCode } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { LogoMark } from '@/components/logo';
import { buttonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { photoUrl } from '@/lib/session-photo';

/**
 * Branded 404 body: big "4 [logo] 4", two stock photos drifting behind, ways back. Used by the
 * route-level not-found page and by event pages whose slug does not exist (server or client).
 */
export function NotFoundView({ event = false }: { event?: boolean }) {
  const t = useTranslations('notFound');
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
        {(
          [
            ['loft', 'top-[18%] left-[8%] h-44 w-60 [--tilt:-7deg]'],
            ['coffee', 'right-[9%] bottom-[14%] h-40 w-56 [--tilt:6deg]'],
          ] as const
        ).map(([photo, cls], i) => (
          <figure
            key={photo}
            className={`absolute overflow-hidden rounded-lg border-4 border-card opacity-70 shadow-[0_24px_48px_-20px_rgb(17_20_17/0.45)] grayscale-[35%] [animation:float_8s_ease-in-out_infinite] ${cls}`}
            style={{ animationDelay: `${i * -2.5}s` }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static stock photo */}
            <img src={photoUrl(photo, 'sm')} alt="" className="size-full object-cover" />
          </figure>
        ))}
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="rounded-full bg-accent-soft px-3 py-1 font-mono text-xs font-bold tracking-[0.08em] text-accent-ink uppercase">
          {t('code')}
        </p>
        <div
          aria-hidden
          className="mt-6 flex items-center gap-2 text-[120px] leading-none font-extrabold tracking-[-0.06em] text-ink sm:gap-4 sm:text-[180px]"
        >
          <span className="-rotate-6">4</span>
          <span className="grid size-[100px] place-items-center rounded-full bg-lime shadow-[0_20px_50px_-20px_rgb(123_209_15/0.9)] [--tilt:0deg] [animation:float_6s_ease-in-out_infinite] sm:size-[150px]">
            <LogoMark size={64} className="text-on-lime sm:hidden" />
            <LogoMark size={96} className="hidden text-on-lime sm:block" />
          </span>
          <span className="rotate-6">4</span>
        </div>
        <h1 className="mt-8 text-[32px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[44px]">
          {t(event ? 'eventTitle' : 'title')}
        </h1>
        <p className="mt-4 max-w-lg text-lead font-medium text-ink-3">{t('lead')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClass('primary', 'lg')}>
            <ArrowLeft className="size-4" aria-hidden /> {t('home')}
          </Link>
          <Link href="/events" className={buttonClass('secondary', 'lg')}>
            <CalendarDays className="size-4" aria-hidden /> {t('events')}
          </Link>
        </div>
        <p className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ink-3">
          <QrCode className="size-4" aria-hidden /> {t('tip')}
        </p>
      </main>
    </>
  );
}
