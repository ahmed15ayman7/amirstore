import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function PATCH(req: Request, ctx: { params: Promise<{ key: string }> }) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const { key } = await ctx.params;
  const p = await prisma.platform.findUnique({ where: { key } });
  if (!p) return Response.json({ error: "المنصة مش موجودة" }, { status: 404 });
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (typeof b.label === "string") data.label = b.label.slice(0, 60);
  if (typeof b.notes === "string") data.notes = JSON.stringify(b.notes.split("\n").map((s: string) => s.trim()).filter(Boolean).slice(0, 10));
  if (typeof b.unit === "string" || typeof b.bundleLabel === "string") {
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(p.meta || "{}"); } catch {}
    if (typeof b.unit === "string") meta.unit = b.unit.slice(0, 20);
    if (typeof b.bundleLabel === "string") meta.bundleLabel = b.bundleLabel.slice(0, 40) || undefined;
    data.meta = JSON.stringify(meta);
  }
  await prisma.platform.update({ where: { key }, data });
  return Response.json({ ok: true });
}
