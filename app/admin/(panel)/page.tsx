import Link from "next/link";
import { prisma } from "@/lib/db";
import { staffPage } from "@/lib/admin-page";
import { gaStats } from "@/lib/ga";
import WavyChart from "@/components/admin/WavyChart";

export const dynamic = "force-dynamic";

const CAIRO = 2 * 3600e3;
const dayStart = (offsetDays = 0) => {
  const d = new Date(Date.now() + CAIRO);
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() - CAIRO - offsetDays * 864e5);
};
const fmt = (n: number) => n.toLocaleString("en-US");
const DAYS = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
const paidish = { status: { in: ["paid", "done"] } };

function delta(a: number, b: number) {
  if (!b) return a ? "جديد النهارده" : "زي امبارح";
  const p = Math.round(((a - b) / b) * 100);
  return p === 0 ? "زي امبارح" : `${p > 0 ? "↑" : "↓"} ${Math.abs(p)}% عن امبارح`;
}

export default async function Overview() {
  const admin = await staffPage();
  const t0 = dayStart(0), y0 = dayStart(1), w0 = dayStart(6);
  const [today, yest, newOrders, newCust, newCustY, week, recent, top, ga] = await Promise.all([
    prisma.order.aggregate({ where: { ...paidish, createdAt: { gte: t0 } }, _sum: { total: true }, _count: true }),
    prisma.order.aggregate({ where: { ...paidish, createdAt: { gte: y0, lt: t0 } }, _sum: { total: true } }),
    prisma.order.count({ where: { status: { notIn: ["paid", "done", "cancel"] } } }),
    prisma.user.count({ where: { createdAt: { gte: t0 } } }),
    prisma.user.count({ where: { createdAt: { gte: y0, lt: t0 } } }),
    prisma.order.findMany({ where: { ...paidish, createdAt: { gte: w0 } }, select: { total: true, createdAt: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: { select: { name: true } } } }),
    prisma.orderItem.groupBy({ by: ["coins", "platform"], where: { order: { ...paidish, createdAt: { gte: dayStart(29) } } }, _sum: { qty: true }, orderBy: { _sum: { qty: "desc" } }, take: 5 }),
    admin.role === "owner" ? gaStats() : Promise.resolve(null),
  ]);

  const bars = Array.from({ length: 7 }, (_, i) => {
    const s = dayStart(6 - i), e = new Date(s.getTime() + 864e5);
    const v = week.filter((o) => o.createdAt >= s && o.createdAt < e).reduce((a, o) => a + o.total, 0);
    return { d: DAYS[new Date(s.getTime() + CAIRO).getUTCDay()], v };
  });
  const max = Math.max(1, ...bars.map((b) => b.v));
  const sales = today._sum.total ?? 0, salesY = yest._sum.total ?? 0;
  const STATUS: Record<string, [string, string]> = { new: ["جديد", "p-new"], paid: ["اتدفع", "p-paid"], done: ["اتشحن", "p-done"], cancel: ["ملغي", "p-cancel"] };
  const gaOk = ga && !("error" in ga) ? ga : null;
  const visits = gaOk?.week.map((d) => {
    const dt = new Date(`${d.date.slice(0, 4)}-${d.date.slice(4, 6)}-${d.date.slice(6)}T12:00:00Z`);
    return { label: DAYS[dt.getUTCDay()], sub: `${dt.getUTCDate()}/${dt.getUTCMonth() + 1} · ${fmt(d.views)} مشاهدة`, a: d.users };
  });
  const srcTotal = gaOk ? Math.max(1, gaOk.sources.reduce((a, s) => a + s.n, 0)) : 1;

  return (
    <>
      <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))" }}>
        <div className="card kpi"><span className="muted">مبيعات النهارده (مدفوعة)</span><b style={{ color: "#FFC21A" }}>{fmt(sales)} ج</b><span className="muted" style={{ color: "#86efac" }}>{delta(sales, salesY)}</span></div>
        <Link href="/admin/orders" className="card kpi" style={{ color: "inherit", textDecoration: "none" }}><span className="muted">طلبات مستنية تأكيد</span><b>{newOrders}</b><span className="muted">دوس تفتح الطلبات</span></Link>
        <div className="card kpi"><span className="muted">عملاء جدد النهارده</span><b>{newCust}</b><span className="muted" style={{ color: "#86efac" }}>{delta(newCust, newCustY)}</span></div>
        <div className="card kpi"><span className="muted">زوار الموقع النهارده (GA)</span><b>{gaOk ? fmt(gaOk.today) : "—"}</b><span className="muted" style={{ color: "#86efac" }}>{gaOk ? delta(gaOk.today, gaOk.yesterday) : admin.role === "owner" ? "اربطه من الإعدادات" : ""}</span></div>
      </div>

      <div className="cols">
        <div className="card" style={{ flex: "2 1 380px" }}>
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}><h2>المبيعات المدفوعة آخر 7 أيام</h2><span className="muted">بالجنيه</span></div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 190, borderBottom: "1px solid #26262c" }} role="img" aria-label={"المبيعات آخر 7 أيام: " + bars.map((b) => `${b.d} ${b.v}`).join("، ")}>
            {bars.map((b, i) => (
              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, justifyContent: "flex-end", height: "100%" }}>
                <span style={{ fontSize: 11, color: "#d4d4d8", fontWeight: 700 }}>{b.v ? fmt(b.v) : ""}</span>
                <div style={{ width: "100%", maxWidth: 40, borderRadius: "8px 8px 2px 2px", background: "linear-gradient(180deg,#FFD24A,#F5A623)", height: Math.max(2, Math.round((b.v / max) * 140)) }} />
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 10, paddingTop: 8 }}>{bars.map((b, i) => <span key={i} style={{ flex: 1, textAlign: "center", fontSize: 11.5, color: "#a1a1aa" }}>{b.d}</span>)}</div>
        </div>

        {admin.role === "owner" && (
          <div className="card stack" style={{ flex: "1 1 260px" }}>
            <div className="row" style={{ justifyContent: "space-between" }}><h2>Google Analytics</h2><span className={`pill ${gaOk ? "p-ok" : "p-bad"}`}>{gaOk ? "متصل" : "مش متصل"}</span></div>
            {gaOk ? (
              <>
                <div className="grid-auto" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
                  <div style={{ background: "#0d0d10", borderRadius: 12, padding: 12 }}><div className="muted">زوار اليوم</div><b style={{ fontSize: 22 }}>{fmt(gaOk.today)}</b></div>
                  <div style={{ background: "#0d0d10", borderRadius: 12, padding: 12 }}><div className="muted">مشاهدات</div><b style={{ fontSize: 22 }}>{fmt(gaOk.views)}</b></div>
                </div>
                <b className="muted" style={{ color: "#d4d4d8" }}>مصادر الزيارات (7 أيام)</b>
                {gaOk.sources.map((s) => (
                  <div key={s.name} className="stack" style={{ gap: 4 }}>
                    <div className="row" style={{ justifyContent: "space-between", fontSize: 13 }}><span dir="ltr">{s.name}</span><b>{Math.round((s.n / srcTotal) * 100)}%</b></div>
                    <div style={{ height: 6, background: "#1c1c22", borderRadius: 4 }}><div style={{ height: 6, borderRadius: 4, background: "#FFC21A", width: `${Math.round((s.n / srcTotal) * 100)}%` }} /></div>
                  </div>
                ))}
              </>
            ) : (
              <p className="muted">{ga && "error" in ga ? `في مشكلة في الربط: ${ga.error}` : "الأرقام هتظهر هنا بعد ما تربط حساب Google Analytics من الإعدادات."} <Link href="/admin/settings">الإعدادات</Link></p>
            )}
          </div>
        )}
      </div>

      {admin.role === "owner" && (
        <div className="card">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
            <h2>الزوار آخر 7 أيام</h2>
            <span className="muted">Google Analytics</span>
          </div>
          {visits ? <WavyChart data={visits} aName="زائر" /> : (
            <p className="muted">الرسم هيظهر هنا بعد ما تربط Google Analytics. <Link href="/admin/settings">الإعدادات</Link></p>
          )}
        </div>
      )}

      <div className="cols">
        <div className="card" style={{ flex: "2 1 420px", padding: 6 }}>
          <div className="row" style={{ justifyContent: "space-between", padding: "10px 12px" }}><h2>أحدث الطلبات</h2><Link className="btn sm" href="/admin/orders">كل الطلبات</Link></div>
          {recent.length === 0 ? <div className="empty">لسه مفيش طلبات</div> : (
            <div className="scroll"><table className="tbl rt">
              <thead><tr><th>الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
              <tbody>{recent.map((o) => { const s = STATUS[o.status] ?? STATUS.new; return (
                <tr key={o.id}><td className="head" data-l="الطلب"><b style={{ color: "#FFC21A" }} dir="ltr">#{o.id}</b></td><td data-l="العميل">{o.user.name}</td><td data-l="الإجمالي" style={{ fontWeight: 800 }}>{fmt(o.total)} ج</td><td data-l="الحالة"><span className={`pill ${s[1]}`}>{s[0]}</span></td></tr>
              ); })}</tbody>
            </table></div>
          )}
        </div>
        <div className="card stack" style={{ flex: "1 1 260px" }}>
          <h2>الأكثر طلبًا (30 يوم)</h2>
          {top.length === 0 ? <p className="muted">لسه مفيش طلبات مدفوعة</p> : top.map((t, i) => (
            <div key={i} className="row" style={{ justifyContent: "space-between", borderBottom: "1px solid #1c1c22", paddingBottom: 8 }}>
              <span>{t.coins ? fmt(t.coins) : "باقة"} · {t.platform}</span><b style={{ color: "#FFC21A" }}>{t._sum.qty} مرة</b>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
