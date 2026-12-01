import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const a = await requireAdmin();
  if (a instanceof Response) return a;
  const u = new URL(req.url);
  const unread = await prisma.notification.count({ where: { read: false } });
  if (u.searchParams.get("count")) return Response.json({ unread });
  const limit = Math.min(200, Number(u.searchParams.get("limit")) || 50);
  const items = await prisma.notification.findMany({ orderBy: { createdAt: "desc" }, take: limit });
  return Response.json({ unread, items: items.map((n) => ({ ...n, createdAt: n.createdAt.toISOString() })) });
}

/* { all: true } | { id, read? } */
export async function PATCH(req: Request) {
  const a = await requireAdmin();
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  if (b.all) await prisma.notification.updateMany({ where: { read: false }, data: { read: true } });
  else if (b.id) await prisma.notification.update({ where: { id: Number(b.id) }, data: { read: b.read === false ? false : true } }).catch(() => {});
  return Response.json({ ok: true });
}
