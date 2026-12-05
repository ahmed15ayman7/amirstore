import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";
import { endOfDay, idList, money, pct, startOfDay } from "@/lib/coupon-input";

export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const code = String(b.code || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 30);
  // a coupon is either a percent or a fixed amount, never both
  const fixed = b.type === "fixed";
  const percent = fixed ? 0 : pct(b.percent);
  const amount = fixed ? money(b.amount) : 0;
  if (!code) return Response.json({ error: "اكتب الكود" }, { status: 400 });
  if (fixed && !amount) return Response.json({ error: "المبلغ لازم يكون من 1 لـ 100,000 جنيه" }, { status: 400 });
  if (!fixed && !percent) return Response.json({ error: "النسبة لازم تكون من 1 لـ 90" }, { status: 400 });
  if (await prisma.coupon.findUnique({ where: { code } })) return Response.json({ error: "الكود ده موجود" }, { status: 409 });
  const maxUses = b.maxUses === "" || b.maxUses == null ? null : Math.max(1, Math.round(Number(b.maxUses)) || 1);
  const c = await prisma.coupon.create({ data: { code, percent: percent!, amount: amount!, startsAt: startOfDay(b.startsAt), endsAt: endOfDay(b.endsAt), maxUses, oncePerUser: b.oncePerUser !== false, active: true, products: idList(b.products), platforms: idList(b.platforms) } });
  await logAction(a.name, `عمل كوبون ${code} بخصم ${fixed ? `${amount} جنيه` : `${percent}%`}`);
  return Response.json({ ok: true, coupon: { code, percent, amount, startsAt: b.startsAt || "", endsAt: b.endsAt || "", maxUses: c.maxUses, oncePerUser: c.oncePerUser, active: true, used: 0, products: JSON.parse(c.products), platforms: JSON.parse(c.platforms) } });
}
