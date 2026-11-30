import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { checkPromo } from "@/lib/promo";
import { promoDiscount } from "@/lib/pricing";
import { POINT_VALUE, pointsEarned, pointsToUse } from "@/lib/points";

export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ orders: [] }, { status: 401 });
  const orders = await prisma.order.findMany({ where: { userId: user.id }, include: { items: true }, orderBy: { createdAt: "desc" } });
  return Response.json({
    orders: orders.map((o) => ({
      id: o.id, date: o.createdAt.toISOString(), total: o.total, status: o.status, pointsEarned: o.pointsEarned, pointsUsed: o.pointsUsed,
      items: o.items.map((i) => ({ id: i.productId, coins: i.coins, qty: i.qty, price: i.price, platform: i.platform, offer: i.offer ?? "" })),
    })),
  });
}

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return Response.json({ error: "لازم تسجل الأول" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const id = String(b.id || "");
  if (!/^AS-[A-Z0-9]{3,10}$/.test(id)) return Response.json({ error: "bad id" }, { status: 400 });
  const cart = (b.cart || {}) as Record<string, number>;
  const ids = Object.keys(cart).filter((k) => Number.isInteger(cart[k]) && cart[k] > 0 && cart[k] < 1000);
  // prices are re-read from the database — never trusted from the client
  const products = await prisma.product.findMany({ where: { id: { in: ids }, ask: false, active: true }, include: { platform: true } });
  if (!products.length) return Response.json({ error: "السلة فاضية" }, { status: 400 });
  const items = products.map((p) => ({
    productId: p.id, coins: p.coins ?? 0, qty: cart[p.id], price: p.price ?? 0,
    platform: p.platform.label.replace(/^[^ ]+ /, ""), offer: p.name ? `${p.name} (${p.sub ?? ""})` : p.sub ?? null,
  }));
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0);
  let percent = checkPromo(b.promo);
  // each customer can use a code once
  if (percent && (await prisma.order.findFirst({ where: { userId: user.id, promo: String(b.promo).trim().toUpperCase() }, select: { id: true } }))) percent = 0;
  const discount = promoDiscount(products.map((p) => ({ price: p.price ?? 0, qty: cart[p.id], kind: p.kind })), percent);
  const payable = subtotal - discount;
  const existing = await prisma.order.findUnique({ where: { id } });
  if (existing) {
    if (existing.userId !== user.id) return Response.json({ error: "duplicate id" }, { status: 409 });
    return Response.json({ ok: true, id: existing.id, total: existing.total, points: user.points, earned: existing.pointsEarned, used: existing.pointsUsed });
  }
  // bonus points: balance is re-read and deducted inside one transaction so it can never go negative
  const result = await prisma.$transaction(async (tx) => {
    const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { points: true } });
    const used = b.usePoints ? pointsToUse(fresh.points, payable) : 0;
    const total = payable - used * POINT_VALUE;
    const earned = pointsEarned(total);
    const order = await tx.order.create({
      data: {
        id, userId: user.id, total, discount, promo: discount ? String(b.promo).trim().toUpperCase() : null,
        pointsUsed: used, pointsEarned: earned,
        pay: String(b.pay || "").slice(0, 80), note: String(b.note || "").slice(0, 500) || null,
        items: { create: items },
      },
    });
    const u = await tx.user.update({ where: { id: user.id }, data: { points: { increment: earned - used } }, select: { points: true } });
    return { id: order.id, total, used, earned, points: u.points };
  });
  return Response.json({ ok: true, ...result });
}
