import { checkPromo } from "@/lib/promo";
import { getUser } from "@/lib/auth";

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const user = await getUser();
  const { percent, error, scope } = await checkPromo(b.code, user?.id);
  if (!percent) return Response.json({ ok: false, error: error || "الكود ده مش صحيح أو انتهى" }, { status: 400 });
  return Response.json({ ok: true, code: String(b.code).trim().toUpperCase(), percent, scope });
}
