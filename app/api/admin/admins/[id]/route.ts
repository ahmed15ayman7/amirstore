import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const t = await prisma.admin.findUnique({ where: { id } });
  if (!t) return Response.json({ error: "المشرف مش موجود" }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (typeof b.role === "string") {
    if (id === a.id) return Response.json({ error: "مينفعش تغيّر دورك" }, { status: 400 });
    data.role = b.role === "owner" ? "owner" : "staff";
  }
  if (typeof b.active === "boolean") {
    if (id === a.id) return Response.json({ error: "مينفعش توقف حسابك" }, { status: 400 });
    data.active = b.active;
  }
  if (typeof b.password === "string") {
    if (b.password.length < 8) return Response.json({ error: "كلمة السر لازم تكون 8 حروف على الأقل" }, { status: 400 });
    data.password = await bcrypt.hash(b.password, 10);
  }
  // never leave the store without an active owner
  if ((data.role === "staff" || data.active === false) && t.role === "owner" && (await prisma.admin.count({ where: { role: "owner", active: true } })) <= 1)
    return Response.json({ error: "لازم يفضل مالك واحد على الأقل" }, { status: 400 });
  await prisma.admin.update({ where: { id }, data });
  await logAction(a.name, typeof b.password === "string" ? `غيّر كلمة سر ${t.name}` : typeof b.active === "boolean" ? `${b.active ? "فعّل" : "وقف"} حساب ${t.name}` : `خلى ${t.name} ${data.role === "owner" ? "مالك" : "موظف طلبات"}`);
  return Response.json({ ok: true });
}
