import { world } from './store';

/**
 * What the world is doing at each point of the journey. Shared by the engine
 * and the page, so a counter in the copy and the people it counts are driven
 * by one number and cannot disagree.
 */
const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* The pass: five plates, then shut. */
export const passOn = (u: number) => smooth(0.72, 1.0, u) * (1 - smooth(1.93, 2.06, u));
export const layersAt = (u: number) => clamp((u - 0.92) / 0.82) * 5.001;
export const shutAt = (u: number) => smooth(1.76, 1.90, u);
export const stageAt = (u: number) => Math.min(4, Math.max(0, Math.ceil(layersAt(u) - 0.3) - 1));
/** The scroll position, within the scene, at which a stage is fully laid. */
export const stageU = (i: number) => Math.min(1.75, Math.max(1.16, 0.92 + ((i + 1.02) / 5.001) * 0.82));
/* The gate */
export const gateAt = (u: number) => clamp((u - 2.06) / 0.80);
/* The building, storey from storey */
export const apartAt = (u: number) => smooth(3.02, 3.42, u) * (1 - smooth(3.80, 4.06, u));
export const sitesAt = (u: number) => smooth(4.02, 4.34, u) * (1 - smooth(4.90, 5.04, u));
export const ringAt = (u: number) => smooth(4.98, 5.10, u) * (1 - smooth(5.95, 6.05, u));
export const musterAt = (u: number) => clamp((u - 5.10) / 0.56);
export const rollAt = (u: number) => { const m = musterAt(u) * 1.5; return clamp((m - 0.97) / 0.5); };
/* The finale: walk out, stand, let the light go, become the mark. */
export const marchAt = (u: number) => clamp((u - 7.0) / 0.36);
export const liftAt = (u: number) => clamp((u - 7.45) / 0.2);
export const solidAt = (u: number) => smooth(7.58, 7.70, u);

export const currentU = () => world.u;
