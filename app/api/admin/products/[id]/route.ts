import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

const int = (v: unknown) => Math.max(0, Math.min(10_000_000, Math.round(Number(v) || 0)));

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const old = await prisma.product.findUnique({ where: { id }, include: { platform: true } });
  if (!old) return Response.json({ error: "الباقة مش موجودة" }, { status: 404 });
  const data: Record<string, unknown> = {};
  if ("coins" in b) data.coins = int(b.coins);
  if ("price" in b) data.price = int(b.price);
  if ("sub" in b) data.sub = String(b.sub).slice(0, 120) || null;
  if ("name" in b) data.name = String(b.name).slice(0, 80) || null;
  if ("tag" in b) data.tag = String(b.tag).slice(0, 40) || null;
  if ("hot" in b) data.hot = !!b.hot;
  if ("active" in b) data.active = !!b.active;
  await prisma.product.update({ where: { id }, data });
  const what = old.name || `${old.coins ?? ""} ${old.platform.label}`;
  if ("price" in b && data.price !== old.price) await logAction(a.name, `غيّر سعر ${what} من ${old.price ?? 0} لـ ${data.price}ج`);
  else if ("active" in b) await logAction(a.name, `${data.active ? "أظهر" : "أخفى"} ${what}`);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const old = await prisma.product.findUnique({ where: { id }, include: { platform: true } });
  if (!old) return Response.json({ ok: true });
  await prisma.product.delete({ where: { id } });
  await logAction(a.name, `حذف ${old.name || old.coins} من ${old.platform.label}`);
  return Response.json({ ok: true });
}
