import { requireAdmin } from "@/lib/admin-auth";
import { sendTelegram } from "@/lib/notify";

export async function POST() {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const ok = await sendTelegram(`✅ رسالة تجربة من لوحة تحكم Amir Store (${a.name})`).catch(() => false);
  if (!ok) return Response.json({ error: "الرسالة موصلتش: اتأكد من التوكن ورقم الشات، وإنك بعت للبوت رسالة الأول" }, { status: 400 });
  return Response.json({ ok: true });
}
