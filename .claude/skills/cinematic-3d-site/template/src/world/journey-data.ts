/** Names, hours and vantages. No three.js here: the page imports this. */
import { CONTACT, PAGES } from '../content';

export { SCENES } from '../content';

/** How many people stand on each storey of the main building, ground up. The
 *  same people walk out for the count, so the number in the copy, the number
 *  on the floors and the number in the yard cannot disagree. */
export const FLOOR_PLAN: readonly number[] = [0, 7, 6, 7, 6, 6, 6];
export const ON_SITE = FLOOR_PLAN.reduce((a, b) => a + b, 0);

/** Where a page other than the home page stands in the same world. */
export const vantageFor = (path: string) =>
  path === '/contact' ? CONTACT.vantage : PAGES.find((p) => p.path === path)?.vantage ?? 6.4;
