import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

const PAGES: [string, string][] = [
  ["نظرة عامة", "/admin"], ["الطلبات", "/admin/orders"], ["الأسعار والمنتجات", "/admin/products"], ["العملاء", "/admin/customers"], ["كوبونات الخصم", "/admin/coupons"],
  ["محتوى الموقع", "/admin/content"], ["البطولة والشركاء والبوت", "/admin/extras"], ["الإشعارات", "/admin/notifications"], ["الإعدادات", "/admin/settings"], ["المشرفين والسجل", "/admin/admins"],
];

export async function GET(req: Request) {
  const a = await requireAdmin();
  if (a instanceof Response) return a;
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (!q) return Response.json({ groups: [] });
  const digits = q.replace(/\D/g, "");
  const [users, orders, products] = await Promise.all([
    prisma.user.findMany({ where: { OR: [{ name: { contains: q, mode: "insensitive" } }, ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []), { email: { contains: q, mode: "insensitive" } }] }, take: 5 }),
    prisma.order.findMany({ where: { OR: [{ id: { contains: q.toUpperCase().replace(/^#/, "") } }, { user: { name: { contains: q, mode: "insensitive" } } }] }, take: 5, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } }),
    a.role === "owner" && digits ? prisma.product.findMany({ where: { OR: [{ coins: Number(digits) }, { price: Number(digits) }] }, take: 5, include: { platform: true } }) : Promise.resolve([]),
  ]);
  const groups = [
    { title: "العملاء", items: users.map((u) => ({ main: u.name, sub: u.phone + (u.blocked ? " · محظور" : ""), href: `/admin/customers/${u.id}` })) },
    { title: "الطلبات", items: orders.map((o) => ({ main: `#${o.id} · ${o.total.toLocaleString("en-US")}ج`, sub: o.user.name, href: "/admin/orders" })) },
    { title: "الباقات", items: products.map((p) => ({ main: `${(p.coins ?? 0).toLocaleString("en-US")} · ${(p.price ?? 0).toLocaleString("en-US")}ج`, sub: p.platform.label + " · " + (p.kind === "offer" ? "عرض" : p.kind === "bundle" ? "باقة" : "أساسي"), href: "/admin/products" })) },
    { title: "الصفحات", items: PAGES.filter(([l]) => l.includes(q)).map(([l, href]) => ({ main: l, sub: "صفحة في اللوحة", href })) },
  ].filter((g) => g.items.length);
  return Response.json({ groups });
}
