import { ArrowRight, Footprints, Radio } from 'lucide-react';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { LogoMark } from '@/components/logo';
import { SiteHeader } from '@/components/site-header';
import { buttonClass } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import { DEMO_EVENT_SLUG } from '@/lib/config';
import { type Photo, photoUrl } from '@/lib/session-photo';

/** Floating cards around the headline. Positions are for ≥ lg; phones get a simple strip. */
const CARDS: { photo: Photo; label: string; className: string }[] = [
  {
    photo: 'stage',
    label: 'Keynote · 09:30',
    className: 'top-[8%] left-[6%] h-44 w-60 [--tilt:-6deg]',
  },
  {
    photo: 'coffee',
    label: 'Coffee break',
    className: 'top-[46%] left-[2%] h-36 w-44 [--tilt:4deg]',
  },
  {
    photo: 'pair-coding',
    label: 'Hacking · 24 h',
    className: 'bottom-[6%] left-[14%] h-48 w-64 [--tilt:-3deg]',
  },
  {
    photo: 'arcade',
    label: 'Gaming room',
    className: 'top-[13%] right-[8%] h-40 w-56 [--tilt:5deg]',
  },
  {
    photo: 'pitch',
    label: 'Finals · Main stage',
    className: 'top-[42%] right-[2%] h-44 w-52 [--tilt:-4deg]',
  },
  {
    photo: 'dinner',
    label: 'Dinner · Catering',
    className: 'bottom-[5%] right-[16%] h-40 w-60 [--tilt:3deg]',
  },
];

export default async function Home({ params }: PageProps<'/[locale]'>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('home');

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <SiteHeader />

      {/* Desktop: photo cards float around the headline. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden lg:block">
        {CARDS.map((card, i) => (
          <PhotoCard
            key={card.photo}
            {...card}
            delay={i * -1.7}
            enter={200 + i * 90}
            className={`absolute ${card.className}`}
          />
        ))}
        {/* Two cards straight from the brand book: the live notice and "you're here". */}
        <div className="absolute top-[31%] left-[12%] w-56 rotate-[-2deg] rounded-md bg-[#111411] p-4 text-[#f3f5f0] shadow-xl [--tilt:-2deg] [animation:pop-in_800ms_var(--ease-smooth)_750ms_both,float_8s_ease-in-out_infinite]">
          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.06em] text-lime uppercase">
            <Radio className="size-3" /> Moved · just now
          </p>
          <p className="mt-1.5 text-sm font-bold">Moved to Congress Hall</p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-[#a9b0a4]">
            <Footprints className="size-3" /> 2 min walk
          </p>
        </div>
        <div className="absolute right-[5%] bottom-[30%] flex items-center gap-2 rounded-full bg-lime px-4 py-2.5 text-sm font-extrabold text-on-lime shadow-xl [--tilt:6deg] [animation:pop-in_800ms_var(--ease-smooth)_850ms_both,float_6s_ease-in-out_infinite]">
          <LogoMark size={20} /> You&apos;re here.
        </div>
      </div>

      <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        {/* Phones: a swipe-free strip of three cards above the headline. */}
        <div aria-hidden className="mb-8 flex justify-center gap-3 lg:hidden">
          {CARDS.slice(0, 3).map((card, i) => (
            <PhotoCard
              key={card.photo}
              {...card}
              delay={i * -1.7}
              enter={i * 90}
              className="relative h-28 w-28 sm:h-36 sm:w-36"
            />
          ))}
        </div>

        <LogoMark size={56} className="fade-up text-ink" />
        <h1 className="fade-up mt-6 [--d:80ms] text-[44px] leading-[0.98] font-extrabold tracking-[-0.045em] sm:text-[64px] lg:text-[84px]">
          {t('titleTop')}
          <br />
          <span className="bg-gradient-to-r from-[#7bd10f] to-[#3f7a00] bg-clip-text text-transparent">
            {t('titleAccent')}
          </span>
        </h1>
        <p className="fade-up mt-6 max-w-xl text-lead [--d:180ms] font-medium text-ink-3">
          {t('lead')}
        </p>
        <div className="fade-up mt-8 flex flex-wrap justify-center gap-3 [--d:270ms]">
          <Link href="/events" className={buttonClass('primary', 'lg')}>
            {t('browseEvents')} <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link href={`/e/${DEMO_EVENT_SLUG}`} className={buttonClass('secondary', 'lg')}>
            {t('openDemo')}
          </Link>
        </div>
        <p className="fade-up mt-6 font-mono text-xs [--d:360ms] font-bold tracking-[0.06em] text-ink-3 uppercase">
          {t('noApp')}
        </p>
      </main>
    </div>
  );
}

function PhotoCard({
  photo,
  label,
  delay,
  enter,
  className,
}: {
  photo: Photo;
  label: string;
  delay: number;
  /** Entrance delay in ms. */
  enter: number;
  className: string;
}) {
  return (
    <figure
      className={`overflow-hidden rounded-lg border-4 border-card bg-card shadow-[0_24px_48px_-20px_rgb(17_20_17/0.45)] [animation:pop-in_800ms_var(--ease-smooth)_both,float_7s_ease-in-out_infinite] ${className}`}
      style={{ animationDelay: `${enter}ms, ${delay}s` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static stock photo */}
      <img src={photoUrl(photo, 'sm')} alt="" className="size-full object-cover" />
      <figcaption className="absolute bottom-2 left-2 rounded-full bg-card/90 px-2 py-0.5 font-mono text-[10px] font-bold text-ink uppercase backdrop-blur max-sm:hidden">
        {label}
      </figcaption>
    </figure>
  );
}
