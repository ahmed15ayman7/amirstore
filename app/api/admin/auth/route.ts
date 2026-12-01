import { adminLogin, clearAdminSession } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

// simple brute-force brake per instance: 8 failed tries per 10 minutes per IP
const fails = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const f = fails.get(ip);
  if (f && f.n >= 8 && Date.now() - f.t < 10 * 60 * 1000) return Response.json({ error: "محاولات كتير، استنى 10 دقايق" }, { status: 429 });
  if (process.env.VERCEL && !process.env.AUTH_SECRET)
    return Response.json({ error: "لازم تضيف AUTH_SECRET في إعدادات Vercel للبيئة دي الأول" }, { status: 503 });
  const b = await req.json().catch(() => ({}));
  const a = await adminLogin(String(b.username || ""), String(b.password || ""));
  if (!a) {
    fails.set(ip, { n: (f && Date.now() - f.t < 10 * 60 * 1000 ? f.n : 0) + 1, t: Date.now() });
    return Response.json({ error: "اسم المستخدم أو كلمة السر غلط" }, { status: 401 });
  }
  fails.delete(ip);
  await logAction(a.name, "سجّل دخول للوحة التحكم");
  return Response.json({ ok: true });
}

export async function DELETE() {
  await clearAdminSession();
  return Response.json({ ok: true });
}
