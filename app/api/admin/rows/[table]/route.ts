import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";
import { logAction } from "@/lib/notify";

/* FAQ and service cards live in their own tables: create / update / delete / reorder */
type T = "faq" | "services";
const ok = (t: string): t is T => t === "faq" || t === "services";
const clean = (t: T, b: Record<string, unknown>) =>
  t === "faq"
    ? { ...(typeof b.question === "string" && { question: b.question.slice(0, 300) }), ...(typeof b.answer === "string" && { answer: b.answer.slice(0, 2000) }) }
    : { ...(typeof b.emoji === "string" && { emoji: b.emoji.slice(0, 8) }), ...(typeof b.title === "string" && { title: b.title.slice(0, 80) }), ...(typeof b.desc === "string" && { desc: b.desc.slice(0, 300) }), ...(typeof b.tab === "string" && { tab: b.tab.slice(0, 30) }) };

export async function POST(_req: Request, ctx: { params: Promise<{ table: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { table } = await ctx.params;
  if (!ok(table)) return Response.json({ error: "?" }, { status: 400 });
  if (table === "faq") {
    const last = await prisma.faq.findFirst({ orderBy: { sort: "desc" } });
    const r = await prisma.faq.create({ data: { question: "سؤال جديد", answer: "", sort: (last?.sort ?? 0) + 1 } });
    await logAction(a.name, "ضاف سؤال للأسئلة الشائعة");
    return Response.json({ ok: true, row: r });
  }
  const last = await prisma.service.findFirst({ orderBy: { sort: "desc" } });
  const r = await prisma.service.create({ data: { emoji: "🎮", title: "خدمة جديدة", desc: "", tab: "android", sort: (last?.sort ?? 0) + 1 } });
  await logAction(a.name, "ضاف كارت خدمة");
  return Response.json({ ok: true, row: r });
}

/* PATCH { id, ...fields } or { order: [ids] } */
export async function PATCH(req: Request, ctx: { params: Promise<{ table: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { table } = await ctx.params;
  if (!ok(table)) return Response.json({ error: "?" }, { status: 400 });
  const b = await req.json().catch(() => ({}));
  if (Array.isArray(b.order)) {
    const ids = b.order.map(Number).filter(Number.isInteger);
    await prisma.$transaction(ids.map((id: number, i: number) => (table === "faq" ? prisma.faq.update({ where: { id }, data: { sort: i } }) : prisma.service.update({ where: { id }, data: { sort: i } }))));
    return Response.json({ ok: true });
  }
  const id = Number(b.id);
  if (table === "faq") await prisma.faq.update({ where: { id }, data: clean("faq", b) });
  else await prisma.service.update({ where: { id }, data: clean("services", b) });
  return Response.json({ ok: true });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ table: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { table } = await ctx.params;
  if (!ok(table)) return Response.json({ error: "?" }, { status: 400 });
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (table === "faq") await prisma.faq.delete({ where: { id } }).catch(() => {});
  else await prisma.service.delete({ where: { id } }).catch(() => {});
  await logAction(a.name, table === "faq" ? "حذف سؤال من الأسئلة الشائعة" : "حذف كارت خدمة");
  return Response.json({ ok: true });
}
