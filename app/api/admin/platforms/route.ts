import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const key = String(b.key || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 30);
  const label = String(b.label || "").trim().slice(0, 60);
  if (!key || !label) return Response.json({ error: "اكتب الاسم والكود" }, { status: 400 });
  if (await prisma.platform.findUnique({ where: { key } })) return Response.json({ error: "الكود ده مستخدم" }, { status: 409 });
  const last = await prisma.platform.findFirst({ orderBy: { sort: "desc" } });
  await prisma.platform.create({ data: { key, label, notes: "[]", meta: "{}", sort: (last?.sort ?? 0) + 1 } });
  await logAction(a.name, `ضاف منصة ${label}`);
  return Response.json({ ok: true, platform: { key, label, notes: "", unit: "كوين", bundleLabel: "", products: [] } });
}
