/* Bonus points — shared by the cart (client) and the orders API (server) so both always agree.
 * The rules (points per 1000ج, value of a point, minimum to redeem) are edited from the dashboard. */
import { DEFAULT_SITE, type PointsRules } from "./site";

const D = DEFAULT_SITE.points;
// kept for places that only show the defaults
export const POINTS_PER_1000 = D.per1000;
export const POINT_VALUE = D.value;
export const MIN_REDEEM = D.min;

/** points earned for an order (on what the customer actually pays) */
export const pointsEarned = (paid: number, r: PointsRules = D) => Math.floor(Math.max(0, paid) / 1000) * r.per1000;

/** how many points can be used on an order: all of them, up to the amount due */
export function pointsToUse(balance: number, payable: number, r: PointsRules = D) {
  if (balance < r.min || payable <= 0 || r.value <= 0) return 0;
  return Math.min(balance, Math.floor(payable / r.value));
}
