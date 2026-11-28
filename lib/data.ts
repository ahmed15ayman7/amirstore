import { prisma } from "@/lib/db";
import type { PlatformMeta, StoreData } from "@/lib/types";
import { promoPublic } from "@/lib/promo";

const DEFAULT_META: PlatformMeta = {
  unit: "كوين", unitPl: "الكوينز", face: "A", game: "eFootball",
  calc: { min: 500, max: 30000, step: 500, quick: [1000, 3000, 5000, 10000, 20000, 30000] },
};
const parseMeta = (s: string): PlatformMeta => {
  try {
    const m = JSON.parse(s || "{}");
    return { ...DEFAULT_META, ...m, calc: { ...DEFAULT_META.calc, ...(m.calc || {}) } };
  } catch {
    return DEFAULT_META;
  }
};

export async function getStoreData(): Promise<StoreData> {
  const [platforms, services, faqs] = await Promise.all([
    prisma.platform.findMany({
      orderBy: { sort: "asc" },
      include: { products: { where: { active: true }, orderBy: { sort: "asc" } } },
    }),
    prisma.service.findMany({ orderBy: { sort: "asc" } }),
    prisma.faq.findMany({ orderBy: { sort: "asc" } }),
  ]);
  return {
    platforms: platforms.map((p) => ({
      key: p.key,
      label: p.label,
      notes: JSON.parse(p.notes) as string[],
      ...parseMeta(p.meta),
      items: p.products.map((it) => ({
        id: it.id, c: it.coins ?? 0, p: it.price ?? 0, s: it.sub ?? undefined, hot: it.hot,
        tag: it.tag ?? undefined, name: it.name ?? undefined, unit: it.unit ?? undefined, ask: it.ask,
        kind: (it.kind as "offer" | "base" | "bundle") ?? "base",
      })),
    })),
    services: services.map((s) => ({ e: s.emoji, t: s.title, d: s.desc, tab: s.tab })),
    faq: faqs.map((f) => [f.question, f.answer] as [string, string]),
    promoPercent: promoPublic().percent,
    promoEndsAt: promoPublic().endsAt,
    // optional: OFFER_ENDS_AT="2026-12-01T23:59:00+02:00" shows a countdown on the offers
    offerEndsAt: process.env.OFFER_ENDS_AT && !isNaN(Date.parse(process.env.OFFER_ENDS_AT)) ? new Date(process.env.OFFER_ENDS_AT).toISOString() : null,
  };
}
