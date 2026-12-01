import { prisma } from "@/lib/db";
import { staffPage } from "@/lib/admin-page";
import OrdersClient, { type OrderRow } from "@/components/admin/OrdersClient";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  await staffPage();
  const rows = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 500, include: { items: true, user: { select: { id: true, name: true, phone: true } } } });
  const orders: OrderRow[] = rows.map((o) => ({
    id: o.id, createdAt: o.createdAt.toISOString(), status: ["new", "paid", "done", "cancel"].includes(o.status) ? o.status : "new",
    total: o.total, discount: o.discount, promo: o.promo, pay: o.pay.replace("طريقة الدفع: ", ""), note: o.note, adminNote: o.adminNote ?? "",
    pointsEarned: o.pointsEarned, pointsUsed: o.pointsUsed, pointsCredited: o.pointsCredited,
    user: { id: o.user.id, name: o.user.name, phone: o.user.phone },
    items: o.items.map((i) => `${i.offer ? i.offer + " · " : ""}${i.coins ? i.coins.toLocaleString("en-US") : ""} ${i.platform}${i.qty > 1 ? " ×" + i.qty : ""}`.trim()),
  }));
  return <OrdersClient orders={orders} />;
}
