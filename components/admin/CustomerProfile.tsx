"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { STATUS, SaveInput, SaveTextarea, api, fmt, fmtDate, useSaver } from "./ui";

type Profile = {
  id: string; name: string; phone: string; email: string; platform: string; points: number; blocked: boolean; blockReason: string; adminNote: string;
  joined: string; spent: number;
  orders: { id: string; at: string; total: number; status: string; items: string }[];
  log: { id: number; amount: number; reason: string; by: string; at: string }[];
};
const REASONS = ["طلبات وهمية", "تحويل مش حقيقي", "إساءة في التعامل", "إساءة استخدام النقاط أو الكوبونات", "سبب تاني"];

export default function CustomerProfile({ c: initial, canEdit }: { c: Profile; canEdit: boolean }) {
  const router = useRouter();
  const { save, toast } = useSaver();
  const [c, setC] = useState(initial);
  const [amt, setAmt] = useState("20");
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const patch = (body: Record<string, unknown>) => api(`/api/admin/customers/${c.id}`, "PATCH", body);

  const toggleBlock = async () => {
    const blocked = !c.blocked;
    if (blocked && !c.blockReason) return toast("اختار سبب الحظر الأول", true);
    setC({ ...c, blocked });
    try {
      await patch({ blocked, blockReason: c.blockReason });
      toast(blocked ? "العميل اتحظر" : "اتلغى الحظر");
    } catch (e) {
      setC({ ...c, blocked: !blocked });
      toast((e as Error).message, true);
    }
  };
  const points = async (sign: 1 | -1) => {
    const n = parseInt(amt, 10);
    if (!n || n < 1) return toast("اكتب عدد نقاط صحيح", true);
    setBusy(true);
    try {
      const d = await api<{ points: number; entry: Profile["log"][number] }>(`/api/admin/customers/${c.id}`, "POST", { amount: sign * n, reason: why.trim() });
      setC({ ...c, points: d.points, log: [d.entry, ...c.log] });
      setWhy("");
      toast(sign > 0 ? `اتضاف ${n} نقطة` : `اتخصم ${n} نقطة`);
    } catch (e) {
      toast((e as Error).message, true);
    }
    setBusy(false);
  };

  return (
    <>
      <Link className="btn sm" href="/admin/customers" style={{ alignSelf: "flex-start" }}>→ رجوع للعملاء</Link>
      <div className="cols">
        <div className="card stack" style={{ flex: "1 1 300px" }}>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <span className="adm-av" style={{ width: 56, height: 56, fontSize: 22 }}>{c.name[0]}</span>
            <div style={{ flex: 1 }}>
              <b style={{ fontSize: 18, display: "block" }}>{c.name}</b>
              <span className={`pill ${c.blocked ? "p-bad" : "p-ok"}`}>{c.blocked ? "محظور" : "نشط"}</span>{" "}
              <span className="muted" style={{ fontSize: 12 }}>عميل من {new Date(c.joined).toLocaleDateString("ar-EG", { month: "long", year: "numeric" })}</span>
            </div>
          </div>
          <label><span className="lbl">الاسم</span><SaveInput className="in" saveKey={`c-name-${c.id}`} value={c.name} disabled={!canEdit} onSave={(v) => patch({ name: v })} /></label>
          <label><span className="lbl">الموبايل</span><SaveInput className="in" dir="ltr" saveKey={`c-phone-${c.id}`} value={c.phone} disabled={!canEdit} onSave={(v) => patch({ phone: v })} /></label>
          <label><span className="lbl">الإيميل</span><SaveInput className="in" dir="ltr" saveKey={`c-email-${c.id}`} value={c.email} placeholder="—" disabled={!canEdit} onSave={(v) => patch({ email: v })} /></label>
          <label><span className="lbl">المنصة</span>
            <select className="in" value={c.platform} disabled={!canEdit} onChange={(e) => { const v = e.target.value; setC({ ...c, platform: v }); save(`c-plat-${c.id}`, () => patch({ platform: v })); }}>
              <option value="">—</option>{["أندرويد", "آيفون", "ستيم", "ببجي", "ألعاب تانية"].map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label><span className="lbl">ملاحظات داخلية (العميل مش بيشوفها)</span><SaveTextarea saveKey={`c-note-${c.id}`} value={c.adminNote} rows={3} onSave={(v) => patch({ adminNote: v })} /></label>
          <a className="btn wa" href={`https://wa.me/${c.phone.replace(/^0/, "20")}`} target="_blank" rel="noopener">كلمه على واتساب</a>
        </div>

        <div className="stack" style={{ flex: "2 1 420px" }}>
          <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
            <div className="card kpi"><span className="muted">الطلبات</span><b>{c.orders.length}</b></div>
            <div className="card kpi"><span className="muted">إجمالي المدفوع</span><b>{fmt(c.spent)} ج</b></div>
            <div className="card kpi"><span className="muted">رصيد النقاط</span><b style={{ color: "#FFC21A" }}>{fmt(c.points)}</b></div>
          </div>

          <div className="card stack" style={c.blocked ? { borderColor: "rgba(239,68,68,.45)", background: "rgba(239,68,68,.05)" } : undefined}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div><h2>الحظر</h2><p className="muted">المحظور بيتطلع من حسابه ومش بيقدر يسجّل دخول ولا يبعت طلبات</p></div>
              {canEdit && <button className={`btn ${c.blocked ? "wa" : "red"}`} onClick={toggleBlock}>{c.blocked ? "إلغاء الحظر" : "حظر العميل"}</button>}
            </div>
            <label><span className="lbl">سبب الحظر</span>
              <select className="in" value={c.blockReason} disabled={!canEdit} onChange={(e) => { const v = e.target.value; setC({ ...c, blockReason: v }); if (c.blocked) save(`c-reason-${c.id}`, () => patch({ blockReason: v })); }}>
                <option value="">—</option>{REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
          </div>

          {canEdit && (
            <div className="card stack">
              <h2>تعديل النقاط</h2>
              <div className="row" style={{ alignItems: "flex-end" }}>
                <label style={{ width: 120 }}><span className="lbl">عدد النقاط</span><input className="in" dir="ltr" inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ""))} /></label>
                <label style={{ flex: "1 1 180px" }}><span className="lbl">السبب</span><input className="in" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="مثلاً: تعويض عن تأخير" /></label>
                <button className="btn" disabled={busy} onClick={() => points(-1)}>خصم</button>
                <button className="btn gold" disabled={busy} onClick={() => points(1)}>إضافة</button>
              </div>
              {c.log.length === 0 ? <p className="muted">لسه مفيش حركة نقاط</p> : c.log.map((l) => (
                <div key={l.id} className="row" style={{ justifyContent: "space-between", borderTop: "1px solid #1c1c22", paddingTop: 8, fontSize: 13 }}>
                  <span>{l.reason}{l.by ? <span className="muted"> · {l.by}</span> : null}</span>
                  <span className="row" style={{ gap: 12 }}><b dir="ltr" style={{ color: l.amount > 0 ? "#86efac" : "#fca5a5" }}>{l.amount > 0 ? "+" : ""}{l.amount}</b><span className="muted">{fmtDate(l.at)}</span></span>
                </div>
              ))}
            </div>
          )}

          <div className="card" style={{ padding: 6 }}>
            <h2 style={{ padding: "10px 12px 4px" }}>طلبات العميل</h2>
            {c.orders.length === 0 ? <div className="empty">لسه مفيش طلبات</div> : (
              <div className="scroll">
                <table className="tbl rt">
                  <thead><tr><th>الطلب</th><th>المحتوى</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
                  <tbody>
                    {c.orders.map((o) => (
                      <tr key={o.id} className="click" onClick={() => router.push("/admin/orders")}>
                        <td className="head" data-l="الطلب"><div><b style={{ color: "#FFC21A" }} dir="ltr">#{o.id}</b><div className="muted" style={{ fontSize: 12 }}>{fmtDate(o.at)}</div></div></td>
                        <td className="wrap" data-l="المحتوى">{o.items}</td>
                        <td data-l="الإجمالي" style={{ fontWeight: 800 }}>{fmt(o.total)} ج</td>
                        <td data-l="الحالة"><span className={`pill p-${o.status}`}>{STATUS[o.status]}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
