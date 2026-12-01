import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const name = String(b.name || "").trim().slice(0, 60);
  const username = String(b.username || "").trim().toLowerCase().replace(/\s/g, "").slice(0, 40);
  const password = String(b.password || "");
  if (!name || !username) return Response.json({ error: "اكتب الاسم واسم المستخدم" }, { status: 400 });
  if (password.length < 8) return Response.json({ error: "كلمة السر لازم تكون 8 حروف على الأقل" }, { status: 400 });
  if (await prisma.admin.findUnique({ where: { username } })) return Response.json({ error: "اسم المستخدم ده موجود" }, { status: 409 });
  const role = b.role === "owner" ? "owner" : "staff";
  const n = await prisma.admin.create({ data: { name, username, role, password: await bcrypt.hash(password, 10) } });
  await logAction(a.name, `ضاف مشرف ${name} (${role === "owner" ? "مالك" : "موظف طلبات"})`);
  return Response.json({ ok: true, admin: { id: n.id, name, username, role, active: true } });
}
