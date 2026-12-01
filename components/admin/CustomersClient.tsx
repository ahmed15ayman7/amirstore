"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { fmt } from "./ui";

export type CustRow = { id: string; name: string; phone: string; email: string; platform: string; points: number; blocked: boolean; joined: string; orders: number; spent: number };

const FILTERS: [string, string, (c: CustRow) => boolean][] = [
  ["all", "الكل", () => true],
  ["active", "نشط", (c) => !c.blocked],
  ["blocked", "محظور", (c) => c.blocked],
  ["points", "عندهم نقاط", (c) => c.points > 0],
  ["buyers", "اشتروا", (c) => c.spent > 0],
  ["vip", "VIP (+10,000ج)", (c) => c.spent >= 10000],
];
const SORTS: Record<string, (a: CustRow, b: CustRow) => number> = {
  recent: (a, b) => b.joined.localeCompare(a.joined),
  spent: (a, b) => b.spent - a.spent,
  points: (a, b) => b.points - a.points,
  orders: (a, b) => b.orders - a.orders,
  name: (a, b) => a.name.localeCompare(b.name, "ar"),
};

/* the customers table stays a table on phones (it scrolls sideways), as asked */
export default function CustomersClient({ rows }: { rows: CustRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");
  const [sort, setSort] = useState("recent");
  const [plat, setPlat] = useState("");
  const platforms = useMemo(() => [...new Set(rows.map((r) => r.platform).filter(Boolean))], [rows]);
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase(), fn = (FILTERS.find((x) => x[0] === f) ?? FILTERS[0])[2];
    return rows.filter((c) => fn(c) && (!plat || c.platform === plat) && (!ql || (c.name + c.phone + c.email).toLowerCase().includes(ql))).sort(SORTS[sort]);
  }, [rows, q, f, sort, plat]);

  return (
    <>
      <div className="card row" style={{ padding: 14 }}>
        <label style={{ flex: "1 1 220px" }}><span className="sr">بحث في العملاء</span><input className="in" placeholder="اسم، موبايل أو إيميل..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <label style={{ width: 150 }}><span className="sr">المنصة</span>
          <select className="in" value={plat} onChange={(e) => setPlat(e.target.value)}><option value="">كل المنصات</option>{platforms.map((p) => <option key={p}>{p}</option>)}</select>
        </label>
        <label style={{ width: 160 }}><span className="sr">ترتيب</span>
          <select className="in" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="recent">الأحدث</option><option value="spent">الأكثر شراءً</option><option value="orders">الأكثر طلبات</option><option value="points">الأكثر نقاطًا</option><option value="name">الاسم</option>
          </select>
        </label>
        <a className="btn" href="/api/admin/export?type=customers">تصدير Excel</a>
        <div className="row" role="group" aria-label="فلترة العملاء" style={{ width: "100%" }}>
          {FILTERS.map(([id, label, fn]) => (
            <button key={id} className={`chip${f === id ? " on" : ""}`} onClick={() => setF(id)}>{label} <span style={{ opacity: 0.7 }}>{rows.filter(fn).length}</span></button>
          ))}
        </div>
      </div>
      <div className="card" style={{ padding: 6 }}>
        {list.length === 0 ? <div className="empty">مفيش عملاء بالبحث أو الفلترة دي</div> : (
          <div className="scroll">
            <table className="tbl" style={{ minWidth: 720 }}>
              <thead><tr><th>العميل</th><th>الموبايل</th><th>الطلبات</th><th>إجمالي المدفوع</th><th>النقاط</th><th>الحالة</th></tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="click" onClick={() => router.push(`/admin/customers/${c.id}`)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && router.push(`/admin/customers/${c.id}`)}>
                    <td><div className="row" style={{ flexWrap: "nowrap" }}><span className="adm-av">{c.name[0]}</span><div><b>{c.name}</b><div className="muted" style={{ fontSize: 12 }}>{c.platform || "—"} · {new Date(c.joined).toLocaleDateString("ar-EG", { month: "short", year: "numeric" })}</div></div></div></td>
                    <td dir="ltr">{c.phone}</td>
                    <td>{c.orders}</td>
                    <td>{fmt(c.spent)} ج</td>
                    <td><b style={{ color: "#FFC21A" }}>{fmt(c.points)}</b></td>
                    <td><span className={`pill ${c.blocked ? "p-bad" : "p-ok"}`}>{c.blocked ? "محظور" : "نشط"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="muted">{list.length} عميل من {rows.length}</p>
    </>
  );
}
