import { ACCENT, MARK, SYMBOL, WORDMARK } from '../world/brandmark';
import { SITE } from '../content';

/** The lockup, from the same outlines the finale is built from. */
export function Logo({ height = 34 }: { height?: number }) {
  return (
    <svg className="logo" role="img" aria-label={SITE.name} viewBox={`0 0 ${MARK.w} ${MARK.h}`} width={Math.round((height * MARK.w) / MARK.h)} height={height} fillRule="evenodd">
      {SYMBOL && <path d={SYMBOL} fill="var(--on-ink)" />}
      {WORDMARK && <path d={WORDMARK} fill="var(--on-ink)" />}
      {ACCENT && <path d={ACCENT} fill="var(--accent)" />}
    </svg>
  );
}
