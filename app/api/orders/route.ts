import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { checkPromo } from "@/lib/promo";
import { promoDiscount } from "@/lib/pricing";
import { pointsEarned, pointsToUse } from "@/lib/points";
import { getSite } from "@/lib/settings";
import { notify } from "@/lib/notify";
import { sendOrder } from "@/lib/telegram";

const STATUS_AR: Record<string, string> = { new: "جديد", paid: "اتدفع", done: "اتشحن", cancel: "ملغي" };

export async function GET() {
  const user = await getUser();
  if (!user) return Response.json({ orders: [] }, { status: 401 });
  const orders = await prisma.order.findMany({ where: { userId: user.id }, include: { items: true }, orderBy: { createdAt: "desc" } });
  return Response.json({
    orders: orders.map((o) => ({
      id: o.id, date: o.createdAt.toISOString(), total: o.total, status: STATUS_AR[o.status] ?? o.status,
      pointsEarned: o.pointsCredited ? o.pointsEarned : 0, pointsUsed: o.pointsUsed,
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
  // one coupon per order: b.promo is a single code (checkPromo refuses anything else)
  const { percent, amount, scope } = await checkPromo(b.promo, user.id);
  const discount = promoDiscount(products.map((p) => ({ price: p.price ?? 0, qty: cart[p.id], kind: p.kind, id: p.id, pk: p.platformKey })), percent, scope, amount);
  const payable = subtotal - discount;
  const existing = await prisma.order.findUnique({ where: { id } });
  if (existing) {
    if (existing.userId !== user.id) return Response.json({ error: "duplicate id" }, { status: 409 });
    return Response.json({ ok: true, id: existing.id, total: existing.total, points: user.points, earned: existing.pointsEarned, used: existing.pointsUsed });
  }
  const rules = (await getSite()).points;
  // used points are deducted now; earned points are credited when an admin confirms the payment
  const result = await prisma.$transaction(async (tx) => {
    const fresh = await tx.user.findUniqueOrThrow({ where: { id: user.id }, select: { points: true } });
    const used = b.usePoints ? pointsToUse(fresh.points, payable, rules) : 0;
    const total = payable - used * rules.value;
    const earned = pointsEarned(total, rules);
    const order = await tx.order.create({
      data: {
        id, userId: user.id, total, discount, promo: discount ? String(b.promo).trim().toUpperCase() : null,
        pointsUsed: used, pointsEarned: earned, pointsCredited: false, status: "new",
        pay: String(b.pay || "").slice(0, 80), note: String(b.note || "").slice(0, 500) || null,
        items: { create: items },
      },
    });
    let points = fresh.points;
    if (used) {
      points = (await tx.user.update({ where: { id: user.id }, data: { points: { decrement: used } }, select: { points: true } })).points;
      await tx.pointsLog.create({ data: { userId: user.id, amount: -used, reason: `استخدمها في طلب #${order.id}` } });
    }
    return { id: order.id, total, used, earned, points };
  });
  const lines = items.map((i) => `${i.offer ? i.offer + " · " : ""}${i.coins ? i.coins.toLocaleString("en-US") + " " : ""}${i.platform}${i.qty > 1 ? " ×" + i.qty : ""}`);
  // dashboard bell, then Telegram with buttons that change the order status
  await notify("order", `طلب جديد #${result.id} من ${user.name} · ${result.total.toLocaleString("en-US")}ج\n${lines.join("\n")}`, "/admin/orders", false);
  await sendOrder(
    {
      id: result.id, status: "new", total: result.total, customer: user.name, phone: user.phone, lines,
      pay: String(b.pay || "").replace("طريقة الدفع: ", ""), promo: discount ? String(b.promo).trim().toUpperCase() : null,
      note: String(b.note || "").trim() || null, pointsUsed: result.used,
    },
    new URL(req.url).origin,
  ).catch(() => {});
  return Response.json({ ok: true, ...result });
}
