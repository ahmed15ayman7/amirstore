import { requireAdmin } from "@/lib/admin-auth";
import { getSecrets, getSite, saveSecrets, saveSite } from "@/lib/settings";
import { DEFAULT_SITE, type Site } from "@/lib/site";
import { logAction } from "@/lib/notify";

const LABEL: Record<string, string> = {
  hero: "الواجهة", marquee: "الشريط المتحرك", features: "المميزات", steps: "خطوات الطلب", about: "ليه إحنا", checks: "ليه إحنا",
  tournament: "البطولة", partners: "صناع المحتوى", contact: "أرقام التواصل", payments: "طرق الدفع", points: "قواعد النقاط", offerEndsAt: "عداد العروض", bot: "ردود الشات بوت",
};
// one log line per section per 10 minutes, so typing doesn't flood the log
const lastLog = new Map<string, number>();

/* PATCH { site: { <section>: value } } and/or { secrets: {...} } — owner only */
export async function PATCH(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  if (b.site && typeof b.site === "object") {
    const patch: Partial<Site> = {};
    for (const k of Object.keys(b.site)) if (k in DEFAULT_SITE) (patch as Record<string, unknown>)[k] = b.site[k];
    await saveSite(patch);
    for (const k of Object.keys(patch)) {
      const key = a.id + k;
      if (Date.now() - (lastLog.get(key) ?? 0) > 600_000) { lastLog.set(key, Date.now()); await logAction(a.name, `عدّل ${LABEL[k] ?? k}`); }
    }
  }
  if (b.secrets && typeof b.secrets === "object") {
    const s: Record<string, string> = {};
    for (const k of ["tgToken", "tgChat", "gaProperty", "gaClientEmail", "gaPrivateKey"]) if (typeof b.secrets[k] === "string") s[k] = b.secrets[k].trim();
    await saveSecrets(s);
    await logAction(a.name, "عدّل إعدادات التكاملات");
  }
  return Response.json({ ok: true });
}

export async function GET() {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const sec = await getSecrets();
  return Response.json({ site: await getSite(), secrets: { tgChat: sec.tgChat, gaProperty: sec.gaProperty, gaClientEmail: sec.gaClientEmail, tgToken: sec.tgToken ? "••••" : "", gaPrivateKey: sec.gaPrivateKey ? "••••" : "" } });
}
