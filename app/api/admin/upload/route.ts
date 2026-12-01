import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

const OK = ["image/png", "image/jpeg", "image/webp", "image/gif", "video/mp4"];
const MAX = { image: 3 * 1024 * 1024, video: 4 * 1024 * 1024 };

/* multipart upload of one image (or a short mp4); stored in the database and served from /api/asset/<id> */
export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const form = await req.formData().catch(() => null);
  const f = form?.get("file");
  if (!(f instanceof File)) return Response.json({ error: "مفيش ملف" }, { status: 400 });
  if (!OK.includes(f.type)) return Response.json({ error: "الصيغة دي مش مدعومة (PNG / JPG / WEBP / GIF / MP4)" }, { status: 400 });
  const limit = f.type.startsWith("video") ? MAX.video : MAX.image;
  if (f.size > limit) return Response.json({ error: `الملف أكبر من ${Math.round(limit / 1024 / 1024)} ميجا` }, { status: 400 });
  const asset = await prisma.asset.create({ data: { mime: f.type, name: f.name.slice(0, 120), data: Buffer.from(await f.arrayBuffer()) } });
  return Response.json({ ok: true, url: `/api/asset/${asset.id}` });
}
