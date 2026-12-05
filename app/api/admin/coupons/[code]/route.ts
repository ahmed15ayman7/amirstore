import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";
import { endOfDay, idList, money, pct, startOfDay } from "@/lib/coupon-input";

export async function PATCH(req: Request, ctx: { params: Promise<{ code: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const code = decodeURIComponent((await ctx.params).code);
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if ("percent" in b) { const p = pct(b.percent); if (!p) return Response.json({ error: "النسبة لازم تكون من 1 لـ 90" }, { status: 400 }); data.percent = p; data.amount = 0; }
  if ("amount" in b) { const m = money(b.amount); if (!m) return Response.json({ error: "المبلغ لازم يكون من 1 لـ 100,000 جنيه" }, { status: 400 }); data.amount = m; data.percent = 0; }
  if ("startsAt" in b) data.startsAt = startOfDay(b.startsAt);
  if ("endsAt" in b) data.endsAt = endOfDay(b.endsAt);
  if ("maxUses" in b) data.maxUses = b.maxUses == null || Number.isNaN(Number(b.maxUses)) ? null : Math.max(1, Math.round(Number(b.maxUses)));
  if ("oncePerUser" in b) data.oncePerUser = !!b.oncePerUser;
  if ("active" in b) data.active = !!b.active;
  if ("products" in b) data.products = idList(b.products);
  if ("platforms" in b) data.platforms = idList(b.platforms);
  await prisma.coupon.update({ where: { code }, data });
  if ("active" in b) await logAction(a.name, `${b.active ? "فعّل" : "وقف"} الكوبون ${code}`);
  else if ("percent" in b) await logAction(a.name, `غيّر خصم الكوبون ${code} لـ ${data.percent}%`);
  else if ("amount" in b) await logAction(a.name, `غيّر خصم الكوبون ${code} لـ ${data.amount} جنيه`);
  else if ("products" in b || "platforms" in b) await logAction(a.name, `غيّر المنتجات اللي عليها الكوبون ${code}`);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const code = decodeURIComponent((await ctx.params).code);
  await prisma.coupon.delete({ where: { code } }).catch(() => {});
  await logAction(a.name, `حذف الكوبون ${code}`);
  return Response.json({ ok: true });
}
