import { prisma } from "@/lib/db";
import { ownerPage } from "@/lib/admin-page";
import CouponsClient, { type Coup } from "@/components/admin/CouponsClient";

export const dynamic = "force-dynamic";

export default async function CouponsPage() {
  await ownerPage();
  const [list, uses] = await Promise.all([
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.order.groupBy({ by: ["promo"], where: { promo: { not: null }, NOT: { status: "cancel" } }, _count: true }),
  ]);
  const used = new Map(uses.map((u) => [u.promo, u._count]));
  const day = (d: Date | null) => (d ? new Date(d.getTime() + 2 * 3600e3).toISOString().slice(0, 10) : "");
  const rows: Coup[] = list.map((c) => ({ code: c.code, percent: c.percent, startsAt: day(c.startsAt), endsAt: day(c.endsAt), maxUses: c.maxUses, oncePerUser: c.oncePerUser, active: c.active, used: used.get(c.code) ?? 0 }));
  return <CouponsClient rows={rows} />;
}
