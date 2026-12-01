import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { normPhone } from "@/lib/auth";
import { logAction } from "@/lib/notify";

/* edit a customer (owner only); admin notes are open to staff */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const b = await req.json().catch(() => ({}));
  const onlyNote = Object.keys(b).every((k) => k === "adminNote");
  const a = await requireAdmin(onlyNote ? "staff" : "owner");
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const u = await prisma.user.findUnique({ where: { id } });
  if (!u) return Response.json({ error: "العميل مش موجود" }, { status: 404 });
  const data: Record<string, unknown> = {};
  if (typeof b.name === "string") { if (b.name.trim().length < 2) return Response.json({ error: "الاسم قصير" }, { status: 400 }); data.name = b.name.trim().slice(0, 80); }
  if (typeof b.phone === "string") {
    const phone = normPhone(b.phone);
    if (!/^01[0125]\d{8}$/.test(phone)) return Response.json({ error: "رقم الموبايل مش صحيح" }, { status: 400 });
    if (phone !== u.phone && (await prisma.user.findUnique({ where: { phone } }))) return Response.json({ error: "الرقم ده متسجل لعميل تاني" }, { status: 409 });
    data.phone = phone;
  }
  if (typeof b.email === "string") data.email = b.email.trim().slice(0, 120) || null;
  if (typeof b.platform === "string") data.platform = b.platform.slice(0, 40) || null;
  if (typeof b.adminNote === "string") data.adminNote = b.adminNote.slice(0, 1000) || null;
  if (typeof b.blockReason === "string") data.blockReason = b.blockReason.slice(0, 120) || null;
  if (typeof b.blocked === "boolean") data.blocked = b.blocked;
  await prisma.user.update({ where: { id }, data });
  if (typeof b.blocked === "boolean") await logAction(a.name, `${b.blocked ? "حظر" : "ألغى حظر"} العميل ${u.name}${b.blocked && b.blockReason ? " (" + b.blockReason + ")" : ""}`);
  else if (data.name || data.phone) await logAction(a.name, `عدّل بيانات العميل ${u.name}`);
  return Response.json({ ok: true });
}

/* add or remove points by hand (owner only) */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const amount = Math.trunc(Number(b.amount));
  if (!amount || Math.abs(amount) > 100000) return Response.json({ error: "عدد النقاط مش صحيح" }, { status: 400 });
  const reason = String(b.reason || "").slice(0, 120) || (amount > 0 ? "إضافة يدوية" : "خصم يدوي");
  const res = await prisma.$transaction(async (tx) => {
    const u = await tx.user.findUniqueOrThrow({ where: { id }, select: { points: true, name: true } });
    const points = Math.max(0, u.points + amount);
    await tx.user.update({ where: { id }, data: { points } });
    const entry = await tx.pointsLog.create({ data: { userId: id, amount: points - u.points, reason, by: a.name } });
    return { points, entry, name: u.name };
  });
  await logAction(a.name, `${amount > 0 ? "ضاف" : "خصم"} ${Math.abs(amount)} نقطة ${amount > 0 ? "لـ" : "من"} ${res.name} (${reason})`);
  return Response.json({ ok: true, points: res.points, entry: { id: res.entry.id, amount: res.entry.amount, reason, by: a.name, at: res.entry.createdAt.toISOString() } });
}
