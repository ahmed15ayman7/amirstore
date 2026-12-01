import { prisma } from "@/lib/db";
import { staffPage } from "@/lib/admin-page";
import NotificationsClient from "@/components/admin/NotificationsClient";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  await staffPage();
  const items = await prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return <NotificationsClient items={items.map((n) => ({ id: n.id, kind: n.kind, text: n.text, link: n.link, read: n.read, createdAt: n.createdAt.toISOString() }))} />;
}
