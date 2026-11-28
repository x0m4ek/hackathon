/**
 * LinkUp logo, from the brand book (source/LinkUp — Logo & Brand Book.html).
 * Line + loop in currentColor; the dot is the only lime part (--color-logo-dot).
 * Bold cut is for 32 px and below, as the brand book asks.
 */
const REGULAR = {
  d: 'M38.6 20.6L38.7 21.6L38.7 22.6L38.7 23.7L38.7 24.7L38.7 25.7L38.7 26.7L38.7 27.7L38.7 28.7L38.7 29.7L38.7 30.7L38.7 31.7L38.7 32.7L38.7 33.8L38.7 34.8L38.7 35.8L38.7 36.8L38.7 37.8L38.7 38.8L38.6 39.8L38.6 40.8L38.6 41.8L38.6 42.8L38.6 43.9L38.6 44.9L38.6 45.9L38.6 46.9L38.6 47.9L38.5 48.9L38.5 49.9L38.4 50.9L38.3 51.9L38.1 52.9L38.0 53.9L37.7 54.9L37.5 55.9L37.2 56.9L36.9 57.8L36.6 58.8L36.3 59.7L35.9 60.7L35.5 61.6L35.1 62.5L34.7 63.5L34.2 64.4L33.8 65.3L33.3 66.1L32.7 67.0L32.2 67.8L31.6 68.6L30.9 69.4L30.2 70.1L29.4 70.8L28.6 71.4L27.8 72.0L26.9 72.5L26.0 72.9L25.1 73.2L24.1 73.4L23.1 73.3L22.1 73.0L21.2 72.6L20.4 72.0L19.6 71.4L18.8 70.7L18.2 69.9L17.6 69.1L17.1 68.3L16.7 67.3L16.5 66.3L16.5 65.3L16.7 64.3L17.0 63.4L17.3 62.4L17.7 61.5L18.1 60.5L18.6 59.7L19.1 58.8L19.7 58.0L20.4 57.3L21.2 56.6L22.1 56.2L23.1 55.9L24.1 55.8L25.1 55.7L26.1 55.8L27.1 55.9L28.1 56.1L29.1 56.4M42.5 64.7L43.2 65.4L44.0 66.0L44.8 66.6L45.6 67.2L46.4 67.8L47.3 68.3L48.1 68.9L49.0 69.4L49.8 69.9L50.7 70.5L51.5 71.0L52.4 71.5L53.3 72.0L54.1 72.5L55.0 72.9L55.9 73.4L56.8 73.8L57.8 74.2L58.7 74.5L59.7 74.8L60.6 75.1L61.6 75.2L62.6 75.3L63.6 75.4L64.6 75.4L65.6 75.3L66.6 75.2L67.6 75.0L68.6 74.8L69.6 74.5L70.5 74.2L71.5 73.9L72.4 73.5L73.3 73.1L74.1 72.5L74.9 71.9L75.6 71.2L76.3 70.5L77.0 69.7L77.6 68.9L78.2 68.1L78.8 67.3L79.5 66.6',
  stroke: 9,
  ends: [
    [38.6, 20.6, 4.5],
    [79.5, 66.6, 4.5],
  ],
  dot: [67.6, 30.8, 6.8],
} as const;

const BOLD = {
  d: 'M39.2 22.1L39.2 23.1L39.2 24.2L39.2 25.2L39.2 26.2L39.2 27.2L39.2 28.2L39.2 29.2L39.2 30.2L39.2 31.2L39.2 32.2L39.2 33.2L39.2 34.2L39.2 35.3L39.2 36.3L39.2 37.3L39.2 38.3L39.2 39.3L39.2 40.3L39.1 41.3L39.1 42.3L39.1 43.3L39.1 44.3L39.1 45.3L39.1 46.4L39.1 47.4L39.1 48.4L39.0 49.4L39.0 50.4L38.9 51.4L38.7 52.4L38.6 53.4L38.3 54.4L38.1 55.3L37.8 56.3L37.5 57.3L37.2 58.2L36.9 59.2L36.5 60.1L36.1 61.1L35.7 62.0L35.3 62.9L34.8 63.8L34.3 64.7L33.8 65.6L33.3 66.4L32.7 67.2L32.0 68.0L31.4 68.7L30.6 69.4L29.8 70.0L29.0 70.6L28.1 71.1L27.2 71.6L26.3 71.9L25.3 72.0L24.3 71.9L23.3 71.5L22.4 71.1L21.6 70.5L20.8 69.8L20.1 69.1L19.5 68.3L18.9 67.5L18.5 66.6L18.3 65.6L18.3 64.6L18.4 63.6L18.7 62.6L19.0 61.6L19.4 60.7L19.8 59.8L20.3 58.9L20.8 58.1L21.4 57.3L22.1 56.6L23.0 56.0L23.9 55.6L24.9 55.4L25.9 55.3L26.9 55.3L27.9 55.4M44.5 65.2L45.3 65.8L46.1 66.4L47.0 67.0L47.8 67.5L48.7 68.1L49.5 68.6L50.4 69.1L51.3 69.7L52.1 70.2L53.0 70.7L53.9 71.2L54.8 71.6L55.7 72.1L56.7 72.5L57.6 72.9L58.6 73.2L59.5 73.5L60.5 73.7L61.5 73.8L62.5 73.9L63.5 73.8L64.6 73.8L65.6 73.7L66.6 73.5L67.6 73.3L68.5 73.0L69.5 72.7L70.4 72.3L71.4 71.9L72.3 71.5L73.1 70.9L73.8 70.2L74.5 69.5L75.2 68.7L75.8 67.9L76.5 67.1L77.1 66.3L77.8 65.5',
  stroke: 12.5,
  ends: [
    [39.2, 22.1, 6.25],
    [77.8, 65.5, 6.25],
  ],
  dot: [65.7, 31.8, 8],
} as const;

export function LogoMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  const cut = size <= 32 ? BOLD : REGULAR;
  return (
    <svg
      viewBox="12 12 72 72"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-hidden
    >
      <path
        d={cut.d}
        fill="none"
        stroke="currentColor"
        strokeWidth={cut.stroke}
        strokeLinejoin="round"
      />
      {cut.ends.map(([cx, cy, r]) => (
        <circle key={cx} cx={cx} cy={cy} r={r} fill="currentColor" />
      ))}
      <circle cx={cut.dot[0]} cy={cut.dot[1]} r={cut.dot[2]} fill="var(--color-logo-dot)" />
    </svg>
  );
}

/** Horizontal lockup: symbol + "LinkUp" wordmark (Manrope 800, −4%). */
export function Logo({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-ink ${className}`}>
      <LogoMark size={size} />
      <span
        className="leading-none font-extrabold tracking-[-0.04em]"
        style={{ fontSize: Math.round(size * 0.62) }}
      >
        LinkUp
      </span>
    </span>
  );
}
