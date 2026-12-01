import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

/* new package (starts hidden until it has a price) */
export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const plat = await prisma.platform.findUnique({ where: { key: String(b.platformKey || "") } });
  if (!plat) return Response.json({ error: "المنصة مش موجودة" }, { status: 404 });
  const kind = ["base", "offer", "bundle"].includes(b.kind) ? b.kind : "base";
  const last = await prisma.product.findFirst({ where: { platformKey: plat.key }, orderBy: { sort: "desc" } });
  const p = await prisma.product.create({
    data: { id: `${plat.key}-${kind}-${crypto.randomBytes(4).toString("hex")}`, platformKey: plat.key, kind, coins: 0, price: 0, name: kind === "bundle" ? "باقة جديدة" : null, active: false, sort: (last?.sort ?? 0) + 1 },
  });
  await logAction(a.name, `ضاف باقة جديدة في ${plat.label}`);
  return Response.json({ ok: true, product: { id: p.id, kind: p.kind, coins: 0, price: 0, sub: "", tag: "", name: p.name ?? "", unit: "", hot: false, ask: false, active: false } });
}

/* reorder: { order: [ids...] } in the new order */
export async function PATCH(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const ids: string[] = Array.isArray(b.order) ? b.order.map(String).slice(0, 500) : [];
  await prisma.$transaction(ids.map((id, i) => prisma.product.update({ where: { id }, data: { sort: i } })));
  return Response.json({ ok: true });
}
