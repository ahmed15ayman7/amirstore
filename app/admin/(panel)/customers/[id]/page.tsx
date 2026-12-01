import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { staffPage } from "@/lib/admin-page";
import CustomerProfile from "@/components/admin/CustomerProfile";

export const dynamic = "force-dynamic";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await staffPage();
  const { id } = await params;
  const u = await prisma.user.findUnique({
    where: { id },
    include: { orders: { orderBy: { createdAt: "desc" }, include: { items: true } }, pointsLog: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!u) notFound();
  const spent = u.orders.filter((o) => o.status === "paid" || o.status === "done").reduce((a, o) => a + o.total, 0);
  return (
    <CustomerProfile
      canEdit={admin.role === "owner"}
      c={{
        id: u.id, name: u.name, phone: u.phone, email: u.email ?? "", platform: u.platform ?? "", points: u.points,
        blocked: u.blocked, blockReason: u.blockReason ?? "", adminNote: u.adminNote ?? "", joined: u.createdAt.toISOString(), spent,
        orders: u.orders.map((o) => ({ id: o.id, at: o.createdAt.toISOString(), total: o.total, status: ["new", "paid", "done", "cancel"].includes(o.status) ? o.status : "new", items: o.items.map((i) => `${i.offer ?? ""} ${i.coins ? i.coins.toLocaleString("en-US") : ""} ${i.platform}`.trim()).join(" + ") })),
        log: u.pointsLog.map((l) => ({ id: l.id, amount: l.amount, reason: l.reason, by: l.by ?? "", at: l.createdAt.toISOString() })),
      }}
    />
  );
}
