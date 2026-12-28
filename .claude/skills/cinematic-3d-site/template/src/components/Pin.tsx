import { useEffect, useRef, type ReactNode } from 'react';
import { world, type Anchor } from '../world/store';

/**
 * A label that belongs to a point in the world. It is drawn by the page and
 * moved by the engine. Decorative by design: everything a pin says is also in
 * the scene's copy, because pins do not exist without WebGL.
 */
export function Pin({ at = [0, 0, 0], from, to, follow, side = 'up', className = '', spoken, children }: {
  at?: [number, number, number]; from: number; to: number;
  follow?: 'first' | 'second' | `storey${number}`; side?: 'up' | 'right' | 'left'; className?: string;
  /** Set when the label holds copy of its own, laid out by the page where there is no world to hang it in. */
  spoken?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [x, y, z] = at;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const a: Anchor = { el, at: [x, y, z], from, to };
    world.anchors.add(a);
    return () => { world.anchors.delete(a); };
  }, [x, y, z, from, to]);
  return (
    <div ref={ref} className={`pin pin--${side} ${className}`.trim()} data-follow={follow} aria-hidden={spoken ? undefined : true}>
      <div className="pin__body">{children}</div>
    </div>
  );
}
