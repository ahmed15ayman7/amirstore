import { prisma } from "@/lib/db";
import { ownerPage } from "@/lib/admin-page";
import { couponScope } from "@/lib/promo";
import CouponsClient, { type Coup, type Catalog } from "@/components/admin/CouponsClient";

export const dynamic = "force-dynamic";

export default async function CouponsPage() {
  await ownerPage();
  const [list, uses, plats] = await Promise.all([
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.order.groupBy({ by: ["promo"], where: { promo: { not: null }, NOT: { status: "cancel" } }, _count: true }),
    prisma.platform.findMany({ orderBy: { sort: "asc" }, include: { products: { where: { ask: false }, orderBy: { sort: "asc" } } } }),
  ]);
  const used = new Map(uses.map((u) => [u.promo, u._count]));
  const day = (d: Date | null) => (d ? new Date(d.getTime() + 2 * 3600e3).toISOString().slice(0, 10) : "");
  const rows: Coup[] = list.map((c) => ({
    code: c.code, percent: c.percent, amount: c.amount, startsAt: day(c.startsAt), endsAt: day(c.endsAt), maxUses: c.maxUses, oncePerUser: c.oncePerUser, active: c.active, used: used.get(c.code) ?? 0,
    ...couponScope(c),
  }));
  const catalog: Catalog = plats.map((p) => {
    let unit = "كوين";
    try { unit = JSON.parse(p.meta || "{}").unit || unit; } catch {}
    return {
      key: p.key, label: p.label,
      products: p.products.map((x) => ({
        id: x.id, kind: x.kind, active: x.active, price: x.price ?? 0,
        title: x.kind === "bundle" && x.name ? `${x.name}${x.coins ? ` + ${x.coins.toLocaleString("en-US")} ${unit}` : ""}` : `${(x.coins ?? 0).toLocaleString("en-US")} ${unit}`,
      })),
    };
  });
  return <CouponsClient rows={rows} catalog={catalog} />;
}
