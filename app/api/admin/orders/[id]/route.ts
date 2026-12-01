import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { setOrderStatus } from "@/lib/orders-admin";
import { logAction } from "@/lib/notify";

const AR: Record<string, string> = { new: "جديد", paid: "اتدفع", done: "اتشحن", cancel: "ملغي" };

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin();
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  if (typeof b.adminNote === "string") await prisma.order.update({ where: { id }, data: { adminNote: b.adminNote.slice(0, 500) || null } });
  if (typeof b.status === "string") {
    if (!(b.status in AR)) return Response.json({ error: "حالة غير معروفة" }, { status: 400 });
    const o = await setOrderStatus(id, b.status, a.name);
    await logAction(a.name, `غيّر حالة الطلب #${id} لـ ${AR[b.status]}`);
    const u = await prisma.user.findUnique({ where: { id: o.userId }, select: { points: true } });
    return Response.json({ ok: true, status: o.status, points: u?.points ?? 0 });
  }
  return Response.json({ ok: true });
}
