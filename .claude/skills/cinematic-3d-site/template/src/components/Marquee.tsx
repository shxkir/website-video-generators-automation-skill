/** A slow, endless line. The list is set twice and slides by half its width,
 *  so the loop has no seam. Hidden from assistive tech, still for reduced motion. */
export function Marquee({ items }: { items: readonly string[] }) {
  const row = (hidden: boolean) => (
    <ul className="lx-marquee__row" aria-hidden={hidden || undefined}>{items.map((t) => <li key={t}>{t}</li>)}</ul>
  );
  return <div className="lx-marquee" aria-hidden><div className="lx-marquee__track">{row(false)}{row(true)}</div></div>;
}
