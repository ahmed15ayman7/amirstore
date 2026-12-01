"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { STATUS, SaveInput, api, fmt, fmtDate, useSaver } from "./ui";

export type OrderRow = {
  id: string; createdAt: string; status: string; total: number; discount: number; promo: string | null; pay: string; note: string | null; adminNote: string;
  pointsEarned: number; pointsUsed: number; pointsCredited: boolean; user: { id: string; name: string; phone: string }; items: string[];
};

const FILTERS: [string, string][] = [["all", "الكل"], ["new", "جديد"], ["paid", "اتدفع"], ["done", "اتشحن"], ["cancel", "ملغي"]];

export default function OrdersClient({ orders: initial }: { orders: OrderRow[] }) {
  const { toast } = useSaver();
  const [orders, setOrders] = useState(initial);
  const [f, setF] = useState("all");
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return orders.filter((o) => (f === "all" || o.status === f) && (!ql || (o.id + o.user.name + o.user.phone + o.items.join(" ")).toLowerCase().includes(ql)));
  }, [orders, f, q]);

  const setStatus = async (o: OrderRow, status: string) => {
    const prev = o.status;
    setOrders((a) => a.map((x) => (x.id === o.id ? { ...x, status } : x)));
    try {
      await api(`/api/admin/orders/${o.id}`, "PATCH", { status });
      if (status === "paid" && o.pointsEarned && !o.pointsCredited) toast(`اتضاف ${o.pointsEarned} نقطة لـ ${o.user.name}`);
      else toast("✓ اتحفظ");
      setOrders((a) => a.map((x) => (x.id === o.id ? { ...x, pointsCredited: status === "paid" || status === "done" ? true : status === "cancel" ? false : x.pointsCredited } : x)));
    } catch (e) {
      setOrders((a) => a.map((x) => (x.id === o.id ? { ...x, status: prev } : x)));
      toast((e as Error).message, true);
    }
  };

  return (
    <>
      <div className="row">
        <div className="row" role="group" aria-label="فلترة الحالة" style={{ flex: "1 1 auto" }}>
          {FILTERS.map(([id, label]) => (
            <button key={id} className={`chip${f === id ? " on" : ""}`} onClick={() => setF(id)}>
              {label} <span style={{ opacity: 0.7 }}>{id === "all" ? orders.length : orders.filter((o) => o.status === id).length}</span>
            </button>
          ))}
        </div>
        <label style={{ width: 220 }}><span className="sr">بحث في الطلبات</span><input className="in" placeholder="رقم طلب، اسم، موبايل..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <a className="btn" href="/api/admin/export?type=orders">تصدير Excel</a>
      </div>

      <div className="card flat-sm" style={{ padding: 6 }}>
        {list.length === 0 ? <div className="empty">مفيش طلبات هنا</div> : (
          <div className="scroll">
            <table className="tbl rt">
              <thead><tr><th>الطلب</th><th>العميل</th><th>المحتوى</th><th>الإجمالي</th><th>النقاط</th><th>الحالة</th><th>ملاحظة الأدمن</th><th></th></tr></thead>
              <tbody>
                {list.map((o) => (
                  <tr key={o.id}>
                    <td className="head" data-l="الطلب">
                      <div><div style={{ color: "#FFC21A", fontWeight: 800 }} dir="ltr">#{o.id}</div><div className="muted" style={{ fontSize: 12 }}>{fmtDate(o.createdAt)} · {o.pay}</div></div>
                    </td>
                    <td data-l="العميل"><div><Link href={`/admin/customers/${o.user.id}`} style={{ color: "#f4f4f5", fontWeight: 800, textDecoration: "none" }}>{o.user.name}</Link><div className="muted" style={{ fontSize: 12 }} dir="ltr">{o.user.phone}</div></div></td>
                    <td className="wrap" data-l="المحتوى"><div>{o.items.map((t, i) => <div key={i}>{t}</div>)}{o.promo && <div className="muted" style={{ fontSize: 12 }}>كود {o.promo} (-{fmt(o.discount)}ج)</div>}{o.note && <div className="muted" style={{ fontSize: 12 }}>ملاحظة العميل: {o.note}</div>}</div></td>
                    <td data-l="الإجمالي" style={{ fontWeight: 800 }}>{fmt(o.total)} ج</td>
                    <td data-l="النقاط"><span className="muted" style={{ fontSize: 12.5 }}>
                      {o.status === "cancel" || !o.pointsEarned ? "—" : o.pointsCredited ? <span style={{ color: "#FFC21A" }}>+{o.pointsEarned}</span> : `هيكسب ${o.pointsEarned}`}
                      {o.pointsUsed ? ` · استخدم ${o.pointsUsed}` : ""}
                    </span></td>
                    <td data-l="الحالة">
                      <label><span className="sr">حالة الطلب {o.id}</span>
                        <select className={`in sel-${o.status}`} style={{ padding: "6px 8px", fontWeight: 800, width: 120 }} value={o.status} onChange={(e) => setStatus(o, e.target.value)}>
                          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                      </label>
                    </td>
                    <td data-l="ملاحظة" style={{ minWidth: 170 }}>
                      <label style={{ flex: 1 }}><span className="sr">ملاحظة الأدمن</span>
                        <SaveInput saveKey={`note-${o.id}`} value={o.adminNote} placeholder="اكتب ملاحظة..." onSave={(v) => api(`/api/admin/orders/${o.id}`, "PATCH", { adminNote: v })} />
                      </label>
                    </td>
                    <td className="nol"><a className="btn sm wa" href={`https://wa.me/${o.user.phone.replace(/^0/, "20")}`} target="_blank" rel="noopener">واتساب</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="muted">«اتدفع» بيضيف نقاط الـ Bonus للعميل، و«ملغي» بيرجّعله أي نقاط استخدمها في الطلب.</p>
    </>
  );
}
