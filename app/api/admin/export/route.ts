import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

const AR: Record<string, string> = { new: "جديد", paid: "اتدفع", done: "اتشحن", cancel: "ملغي" };
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@]/.test(s)) s = "'" + s; // keep spreadsheet formulas from running
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (rows: unknown[][]) => "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n"); // BOM so Excel reads Arabic

/* CSV that opens in Excel: ?type=orders | customers */
export async function GET(req: Request) {
  const a = await requireAdmin();
  if (a instanceof Response) return a;
  const type = new URL(req.url).searchParams.get("type");
  const day = new Date().toISOString().slice(0, 10);
  let body = "";
  if (type === "customers") {
    const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true } } } });
    body = csv([["الاسم", "الموبايل", "الإيميل", "المنصة", "الطلبات", "النقاط", "محظور", "تاريخ التسجيل"], ...users.map((u) => [u.name, u.phone, u.email, u.platform, u._count.orders, u.points, u.blocked ? "نعم" : "لا", u.createdAt.toISOString().slice(0, 10)])]);
  } else {
    const orders = await prisma.order.findMany({ orderBy: { createdAt: "desc" }, include: { user: true, items: true } });
    body = csv([["رقم الطلب", "التاريخ", "العميل", "الموبايل", "المحتوى", "الإجمالي", "الخصم", "الكود", "نقاط مستخدمة", "نقاط مكتسبة", "الدفع", "الحالة", "ملاحظة العميل", "ملاحظة الأدمن"],
      ...orders.map((o) => [o.id, o.createdAt.toISOString().replace("T", " ").slice(0, 16), o.user.name, o.user.phone, o.items.map((i) => `${i.offer ?? ""} ${i.coins} ${i.platform} x${i.qty}`.trim()).join(" + "), o.total, o.discount, o.promo, o.pointsUsed, o.pointsEarned, o.pay, AR[o.status] ?? "جديد", o.note, o.adminNote])]);
  }
  return new Response(body, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="amirstore-${type === "customers" ? "customers" : "orders"}-${day}.csv"` } });
}
