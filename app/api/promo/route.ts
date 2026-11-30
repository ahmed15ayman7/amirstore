import { checkPromo } from "@/lib/promo";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const percent = checkPromo(b.code);
  if (!percent) return Response.json({ ok: false, error: "الكود ده مش صحيح أو انتهى" }, { status: 400 });
  const code = String(b.code).trim().toUpperCase();
  // each customer can use a code once
  const user = await getUser();
  if (user && (await prisma.order.findFirst({ where: { userId: user.id, promo: code }, select: { id: true } })))
    return Response.json({ ok: false, error: "استخدمت الكود ده قبل كده، الكود بيتستخدم مرة واحدة بس" }, { status: 400 });
  return Response.json({ ok: true, code, percent });
}
