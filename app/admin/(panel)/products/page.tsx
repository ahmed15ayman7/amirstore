import { prisma } from "@/lib/db";
import { ownerPage } from "@/lib/admin-page";
import ProductsClient, { type Plat } from "@/components/admin/ProductsClient";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  await ownerPage();
  const ps = await prisma.platform.findMany({ orderBy: { sort: "asc" }, include: { products: { orderBy: { sort: "asc" } } } });
  const plats: Plat[] = ps.map((p) => {
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(p.meta || "{}"); } catch {}
    return {
      key: p.key, label: p.label, notes: (JSON.parse(p.notes || "[]") as string[]).join("\n"),
      unit: String(meta.unit ?? "كوين"), bundleLabel: String(meta.bundleLabel ?? ""),
      products: p.products.map((x) => ({ id: x.id, kind: x.kind, coins: x.coins ?? 0, price: x.price ?? 0, sub: x.sub ?? "", tag: x.tag ?? "", name: x.name ?? "", unit: x.unit ?? "", hot: x.hot, ask: x.ask, active: x.active })),
    };
  });
  return <ProductsClient plats={plats} />;
}
