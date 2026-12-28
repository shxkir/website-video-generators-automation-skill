/**
 * The one channel between the page and the 3D world.
 *
 * React never re-renders per frame and the engine never touches React. The
 * page writes where the reader is (`u`); the engine writes what the world is
 * doing back onto elements the page has registered. Everything here is plain
 * mutable data plus one tiny event list for the few values the UI does need
 * to re-render on.
 */

export type Quality = 'high' | 'mid' | 'low' | 'still' | 'none';

export interface Anchor {
  el: HTMLElement;
  /** World position the element is pinned to. */
  at: [number, number, number];
  /** Journey range in which the label is shown. */
  from: number;
  to: number;
}

export const world = {
  /** Journey position. The integer part is the scene, the fraction is how far
   *  through it the reader has scrolled. */
  u: 0,
  /** Which view is on screen: the scrolling journey, or one fixed vantage. */
  mode: 'journey' as 'journey' | 'vantage',
  /** Set when nothing of the canvas is visible, so nothing is drawn. */
  covered: false,
  pointer: { x: 0, y: 0, active: false },
  /** Which of the three sites are lit. */
  scope: [1, 1, 1] as [number, number, number],
  anchors: new Set<Anchor>(),
};

export interface UiState {
  ready: boolean;
  progress: number;
  quality: Quality | null;
}

let ui: UiState = { ready: false, progress: 0, quality: null };
const listeners = new Set<() => void>();

export const getUi = () => ui;
export const setUi = (patch: Partial<UiState>) => {
  ui = { ...ui, ...patch };
  listeners.forEach((l) => l());
};
export const subscribeUi = (l: () => void) => {
  listeners.add(l);
  return () => { listeners.delete(l); };
};
