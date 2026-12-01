import "server-only";
import { prisma } from "@/lib/db";
import { isScoped, type PromoScope } from "@/lib/pricing";

/**
 * Coupons live in the Coupon table and are managed from the dashboard.
 * A coupon applies to the whole cart, or only to chosen products / platforms (its scope).
 * Checks: active, inside its dates, under its max uses, and (when oncePerUser) not used before by this customer.
 * Cancelled orders don't count as a use.
 */
const live = { NOT: { status: "cancel" } };
const arr = (s: string) => { try { const v = JSON.parse(s || "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
export const couponScope = (c: { products: string; platforms: string }): PromoScope => ({ products: arr(c.products), platforms: arr(c.platforms) });

export async function checkPromo(code: unknown, userId?: string): Promise<{ percent: number; error?: string; scope?: PromoScope }> {
  const given = String(code || "").trim().toUpperCase();
  if (!given) return { percent: 0 };
  const c = await prisma.coupon.findUnique({ where: { code: given } });
  const now = new Date();
  if (!c || !c.active || c.percent <= 0 || c.percent >= 100 || (c.startsAt && c.startsAt > now) || (c.endsAt && c.endsAt <= now))
    return { percent: 0, error: "الكود ده مش صحيح أو انتهى" };
  if (c.maxUses != null && (await prisma.order.count({ where: { promo: given, ...live } })) >= c.maxUses)
    return { percent: 0, error: "الكود ده خلص عدد مرات استخدامه" };
  if (userId && c.oncePerUser && (await prisma.order.findFirst({ where: { userId, promo: given, ...live }, select: { id: true } })))
    return { percent: 0, error: "استخدمت الكود ده قبل كده، الكود بيتستخدم مرة واحدة بس" };
  return { percent: c.percent, scope: couponScope(c) };
}

/** what the page may show (never a code): the best live %, when it ends, and whether it's only on some products */
export async function promoPublic() {
  const now = new Date();
  const list = await prisma.coupon
    .findMany({ where: { active: true, OR: [{ startsAt: null }, { startsAt: { lte: now } }], AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] }, orderBy: { percent: "desc" } })
    .catch(() => []);
  const best = list[0];
  return { percent: best?.percent ?? 0, endsAt: best?.endsAt ? best.endsAt.toISOString() : null, scoped: best ? isScoped(couponScope(best)) : false };
}
