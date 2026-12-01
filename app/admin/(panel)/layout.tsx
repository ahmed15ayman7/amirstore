import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/db";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  const [newOrders, unread] = await Promise.all([
    prisma.order.count({ where: { status: { notIn: ["paid", "done", "cancel"] } } }),
    prisma.notification.count({ where: { read: false } }),
  ]);
  return (
    <AdminShell admin={{ name: admin.name, role: admin.role }} newOrders={newOrders} unread={unread}>
      {children}
    </AdminShell>
  );
}
