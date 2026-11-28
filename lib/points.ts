/* Bonus points — shared by the cart (client) and the orders API (server) so both always agree.
 * Change the numbers here to change the program. */
export const POINTS_PER_1000 = 20; // points earned for every full 1000ج paid
export const POINT_VALUE = 1; // 1 point = 1ج when redeemed
export const MIN_REDEEM = 100; // smallest balance that can be used

/** points earned for an order (on what the customer actually pays) */
export const pointsEarned = (paid: number) => Math.floor(Math.max(0, paid) / 1000) * POINTS_PER_1000;

/** how many points can be used on an order: all of them, up to the amount due */
export function pointsToUse(balance: number, payable: number) {
  if (balance < MIN_REDEEM || payable <= 0) return 0;
  return Math.min(balance, Math.floor(payable / POINT_VALUE));
}
