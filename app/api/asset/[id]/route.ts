import { prisma } from "@/lib/db";

/* public: images uploaded from the dashboard (tournament poster, hero video...) */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const a = await prisma.asset.findUnique({ where: { id } });
  if (!a) return new Response("not found", { status: 404 });
  return new Response(new Uint8Array(a.data), {
    headers: { "Content-Type": a.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
