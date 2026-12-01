import { prisma } from "@/lib/db";
import { ownerPage } from "@/lib/admin-page";
import AdminsClient from "@/components/admin/AdminsClient";

export const dynamic = "force-dynamic";

export default async function AdminsPage() {
  const me = await ownerPage();
  const [admins, log] = await Promise.all([
    prisma.admin.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 300 }),
  ]);
  return (
    <AdminsClient
      meId={me.id}
      admins={admins.map((a) => ({ id: a.id, name: a.name, username: a.username, role: a.role, active: a.active }))}
      log={log.map((l) => ({ id: l.id, who: l.who, action: l.action, at: l.createdAt.toISOString() }))}
    />
  );
}
