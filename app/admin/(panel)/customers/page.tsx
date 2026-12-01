import { prisma } from "@/lib/db";
import { staffPage } from "@/lib/admin-page";
import CustomersClient, { type CustRow } from "@/components/admin/CustomersClient";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  await staffPage();
  const [users, sums] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: "desc" }, take: 2000, select: { id: true, name: true, phone: true, email: true, platform: true, points: true, blocked: true, createdAt: true, _count: { select: { orders: true } } } }),
    prisma.order.groupBy({ by: ["userId"], where: { status: { in: ["paid", "done"] } }, _sum: { total: true } }),
  ]);
  const spent = new Map(sums.map((s) => [s.userId, s._sum.total ?? 0]));
  const rows: CustRow[] = users.map((u) => ({
    id: u.id, name: u.name, phone: u.phone, email: u.email ?? "", platform: u.platform ?? "", points: u.points, blocked: u.blocked,
    joined: u.createdAt.toISOString(), orders: u._count.orders, spent: spent.get(u.id) ?? 0,
  }));
  return <CustomersClient rows={rows} />;
}
