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

type Checked = { percent: number; amount: number; error?: string; scope?: PromoScope };
const bad = (error: string): Checked => ({ percent: 0, amount: 0, error });

/** one code per order: the code is a single value, anything that isn't one plain code is refused */
export async function checkPromo(code: unknown, userId?: string): Promise<Checked> {
  const given = String(code || "").trim().toUpperCase();
  if (!given) return { percent: 0, amount: 0 };
  if (!/^[A-Z0-9_-]{1,30}$/.test(given)) return bad("اكتب كود خصم واحد بس");
  const c = await prisma.coupon.findUnique({ where: { code: given } });
  const now = new Date();
  const valueOk = c && (c.amount > 0 || (c.percent > 0 && c.percent < 100));
  if (!c || !c.active || !valueOk || (c.startsAt && c.startsAt > now) || (c.endsAt && c.endsAt <= now)) return bad("الكود ده مش صحيح أو انتهى");
  if (c.maxUses != null && (await prisma.order.count({ where: { promo: given, ...live } })) >= c.maxUses) return bad("الكود ده خلص عدد مرات استخدامه");
  if (userId && c.oncePerUser && (await prisma.order.findFirst({ where: { userId, promo: given, ...live }, select: { id: true } })))
    return bad("استخدمت الكود ده قبل كده، الكود بيتستخدم مرة واحدة بس");
  return c.amount > 0 ? { percent: 0, amount: c.amount, scope: couponScope(c) } : { percent: c.percent, amount: 0, scope: couponScope(c) };
}

/** what the page may show (never a code): the best live % (or, if none, the best fixed amount), when it ends, and whether it's only on some products */
export async function promoPublic() {
  const now = new Date();
  const list = await prisma.coupon
    .findMany({ where: { active: true, OR: [{ startsAt: null }, { startsAt: { lte: now } }], AND: [{ OR: [{ endsAt: null }, { endsAt: { gt: now } }] }] }, orderBy: [{ percent: "desc" }, { amount: "desc" }] })
    .catch(() => []);
  const best = list.find((c) => c.amount > 0 || (c.percent > 0 && c.percent < 100));
  return {
    percent: best && !best.amount ? best.percent : 0, amount: best?.amount ?? 0,
    endsAt: best?.endsAt ? best.endsAt.toISOString() : null, scoped: best ? isScoped(couponScope(best)) : false,
  };
}
