import { requireAdmin } from "@/lib/admin-auth";
import { setOrderStatus } from "@/lib/orders-admin";
import { logAction } from "@/lib/notify";

const AR: Record<string, string> = { new: "جديد", paid: "اتدفع", done: "اتشحن", cancel: "ملغي" };

/** POST { ids: string[], status, noPoints? }: change many orders at once, each in its own transaction */
export async function POST(req: Request) {
  const a = await requireAdmin();
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const ids: string[] = Array.isArray(b.ids) ? [...new Set(b.ids.map(String))].slice(0, 1000) as string[] : [];
  if (!ids.length) return Response.json({ error: "اختار طلبات الأول" }, { status: 400 });
  if (typeof b.status !== "string" || !(b.status in AR)) return Response.json({ error: "حالة غير معروفة" }, { status: 400 });
  const noPoints = !!b.noPoints;
  const done: { id: string; status: string; pointsEarned: number; pointsCredited: boolean }[] = [];
  const failed: string[] = [];
  for (const id of ids) {
    try {
      const o = await setOrderStatus(id, b.status, a.name, { noPoints });
      done.push({ id: o.id, status: o.status, pointsEarned: o.pointsEarned, pointsCredited: o.pointsCredited });
    } catch { failed.push(id); }
  }
  await logAction(a.name, `غيّر حالة ${done.length} طلب لـ ${AR[b.status]}${noPoints && (b.status === "paid" || b.status === "done") ? " (بدون نقاط)" : ""}`);
  return Response.json({ ok: true, done, failed });
}
