import "server-only";

/**
 * Promo codes. They apply to the whole cart (offers, base prices and bundles).
 * - Built-in campaigns below (code, %, end date). The server rejects a code after its end date.
 * - Optional extra code from env: PROMO_CODE="AMIR10" PROMO_PERCENT="10" PROMO_ENDS_AT="2026-12-31T23:59:59+02:00"
 */
type Promo = { code: string; percent: number; endsAt?: string };

const CAMPAIGNS: Promo[] = [
  // أسبوع واحد بس: من 28 نوفمبر لحد آخر يوم 5 ديسمبر 2026 (توقيت مصر)
  { code: "AMIRSTORE", percent: 10, endsAt: "2026-12-05T23:59:59+02:00" },
];

function allPromos(): Promo[] {
  const list = [...CAMPAIGNS];
  const envCode = (process.env.PROMO_CODE || "").trim().toUpperCase();
  if (envCode) list.push({ code: envCode, percent: Number(process.env.PROMO_PERCENT || 10), endsAt: process.env.PROMO_ENDS_AT || undefined });
  return list;
}

const isLive = (p: Promo, now = Date.now()) =>
  Number.isFinite(p.percent) && p.percent > 0 && p.percent < 100 && (!p.endsAt || isNaN(Date.parse(p.endsAt)) || Date.parse(p.endsAt) > now);

export const activePromos = () => allPromos().filter((p) => isLive(p));

/** returns the discount % for a code, or 0 when it's wrong or expired */
export function checkPromo(code: unknown): number {
  const given = String(code || "").trim().toUpperCase();
  if (!given) return 0;
  return activePromos().find((p) => p.code.toUpperCase() === given)?.percent ?? 0;
}

/** what the page may show (never the code itself): best live % and when it ends */
export function promoPublic() {
  const live = activePromos();
  if (!live.length) return { percent: 0, endsAt: null as string | null };
  const best = live.reduce((a, b) => (b.percent > a.percent ? b : a));
  return { percent: best.percent, endsAt: best.endsAt && !isNaN(Date.parse(best.endsAt)) ? new Date(best.endsAt).toISOString() : null };
}
