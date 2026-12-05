import { checkPromo } from "@/lib/promo";
import { getUser } from "@/lib/auth";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const user = await getUser();
  const { percent, amount, error, scope } = await checkPromo(b.code, user?.id);
  if (!percent && !amount) return Response.json({ ok: false, error: error || "الكود ده مش صحيح أو انتهى" }, { status: 400 });
  return Response.json({ ok: true, code: String(b.code).trim().toUpperCase(), percent, amount, scope });
}
