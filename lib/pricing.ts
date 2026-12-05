/* Shared (client + server) pricing helpers so the cart and the stored order always agree */
/** promo codes apply to everything in the cart: offers, base prices and bundles */
export const isPromoKind = (kind: string) => kind === "offer" || kind === "base" || kind === "bundle";

/** a coupon's scope: empty lists = every product; otherwise these product ids and/or every product of these platforms */
export type PromoScope = { products: string[]; platforms: string[] };
export const isScoped = (s?: PromoScope | null) => !!s && (s.products.length > 0 || s.platforms.length > 0);
export const inScope = (s: PromoScope | null | undefined, id?: string, platformKey?: string) =>
  !isScoped(s) || (!!id && s!.products.includes(id)) || (!!platformKey && s!.platforms.includes(platformKey));

/** a coupon takes either a percent or a fixed amount (EGP) off the eligible lines; a fixed amount never goes past their total */
export function promoDiscount(lines: { price: number; qty: number; kind: string; id?: string; pk?: string }[], percent: number, scope?: PromoScope | null, amount = 0) {
  if (!percent && !amount) return 0;
  const eligible = lines.filter((l) => isPromoKind(l.kind) && inScope(scope, l.id, l.pk)).reduce((a, l) => a + l.price * l.qty, 0);
  return amount > 0 ? Math.min(amount, eligible) : Math.round((eligible * percent) / 100);
}
/** "10%" or "100 ج" */
export const dealText = (d: { percent: number; amount?: number }) => (d.amount ? `${d.amount.toLocaleString("en-US")} ج` : `${d.percent}%`);


/** price per 1000 coins */
export const per1000 = (coins: number, price: number) => (coins ? Math.round((price / coins) * 1000) : 0);

const num = (n: number) => n.toLocaleString("en-US");
/** "500 كوين" · "سواريز + 50 كوين" · "برايم" */
export function itemTitle(it: { kind: string; name?: string; c: number }, unit = "كوين") {
  if (it.kind === "bundle" && it.name) return it.c ? `${it.name} + ${num(it.c)} ${unit}` : it.name;
  return `${num(it.c)} ${unit}`;
}
