import { requireAdmin } from "@/lib/admin-auth";
import { getSecrets, saveSecrets } from "@/lib/settings";
import { gaStats } from "@/lib/ga";
import { logAction } from "@/lib/notify";

/*
 * POST { action: "key", json }      → the service-account key file (as text); keeps only client_email + private_key
 * POST { action: "property", id }   → the GA4 property number
 * POST { action: "test" }           → runs a live report and says what's wrong if it fails
 * POST { action: "disconnect" }
 */
export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));

  if (b.action === "key") {
    let k: { client_email?: string; private_key?: string; type?: string };
    try { k = JSON.parse(String(b.json || "")); } catch { return Response.json({ error: "الملف ده مش JSON صحيح" }, { status: 400 }); }
    if (k.type !== "service_account" || !k.client_email || !k.private_key?.includes("PRIVATE KEY"))
      return Response.json({ error: "ده مش ملف مفتاح Service Account (لازم يكون فيه client_email و private_key)" }, { status: 400 });
    await saveSecrets({ gaClientEmail: k.client_email, gaPrivateKey: k.private_key });
    await logAction(a.name, "رفع مفتاح Google Analytics");
    return Response.json({ ok: true, email: k.client_email });
  }
  if (b.action === "property") {
    const id = String(b.id || "").replace(/\D/g, "");
    if (!id) return Response.json({ error: "اكتب رقم الـ Property (أرقام بس)" }, { status: 400 });
    await saveSecrets({ gaProperty: id });
    return Response.json({ ok: true });
  }
  if (b.action === "test") {
    const s = await getSecrets();
    if (!s.gaClientEmail || !s.gaPrivateKey) return Response.json({ error: "ارفع ملف المفتاح الأول" }, { status: 400 });
    if (!s.gaProperty) return Response.json({ error: "اكتب رقم الـ Property" }, { status: 400 });
    const r = await gaStats(true);
    if (!r) return Response.json({ error: "البيانات ناقصة" }, { status: 400 });
    if ("error" in r) {
      const hint = /permission|PERMISSION_DENIED|403/i.test(r.error) ? ` — ضيف ${s.gaClientEmail} كـ Viewer في GA: Admin ← Property access management` : /not found|404/i.test(r.error) ? " — اتأكد من رقم الـ Property" : "";
      return Response.json({ error: r.error + hint }, { status: 400 });
    }
    return Response.json({ ok: true, today: r.today, views: r.views });
  }
  if (b.action === "disconnect") {
    await saveSecrets({ gaClientEmail: "", gaPrivateKey: "", gaProperty: "" });
    await logAction(a.name, "فصل Google Analytics");
    return Response.json({ ok: true });
  }
  return Response.json({ error: "?" }, { status: 400 });
}
