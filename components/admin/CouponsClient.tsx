"use client";
import { useState } from "react";
import { SaveInput, Switch, api, useSaver } from "./ui";

export type Coup = { code: string; percent: number; startsAt: string; endsAt: string; maxUses: number | null; oncePerUser: boolean; active: boolean; used: number };

const state = (c: Coup) => {
  const today = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
  if (!c.active) return ["موقوف", "p-bad"];
  if (c.endsAt && c.endsAt < today) return ["انتهى", "p-bad"];
  if (c.startsAt && c.startsAt > today) return ["لسه مبدأش", "p-paid"];
  if (c.maxUses != null && c.used >= c.maxUses) return ["خلص", "p-bad"];
  return ["شغال", "p-ok"];
};

export default function CouponsClient({ rows: initial }: { rows: Coup[] }) {
  const { save, toast } = useSaver();
  const [rows, setRows] = useState(initial);
  const [n, setN] = useState({ code: "", percent: "10", startsAt: "", endsAt: "", maxUses: "", oncePerUser: true });
  const patch = (code: string, body: Record<string, unknown>) => api(`/api/admin/coupons/${encodeURIComponent(code)}`, "PATCH", body);
  const set = (c: Coup, p: Partial<Coup>) => {
    setRows((r) => r.map((x) => (x.code === c.code ? { ...x, ...p } : x)));
    save(`cp-${c.code}-${Object.keys(p)[0]}`, () => patch(c.code, p));
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const d = await api<{ coupon: Coup }>("/api/admin/coupons", "POST", n);
      setRows((r) => [d.coupon, ...r]);
      setN({ code: "", percent: "10", startsAt: "", endsAt: "", maxUses: "", oncePerUser: true });
      toast(`الكوبون ${d.coupon.code} اتعمل`);
    } catch (err) { toast((err as Error).message, true); }
  };
  const del = async (c: Coup) => {
    if (!confirm(`حذف الكوبون ${c.code}؟`)) return;
    try {
      await api(`/api/admin/coupons/${encodeURIComponent(c.code)}`, "DELETE");
      setRows((r) => r.filter((x) => x.code !== c.code));
    } catch (err) { toast((err as Error).message, true); }
  };

  return (
    <div className="cols">
      <div className="card flat-sm" style={{ flex: "2 1 520px", padding: 6 }}>
        {rows.length === 0 ? <div className="empty">مفيش كوبونات لسه</div> : (
          <div className="scroll">
            <table className="tbl rt">
              <thead><tr><th>الكود</th><th>الخصم %</th><th>يبدأ</th><th>ينتهي</th><th>الاستخدام</th><th>مرة لكل عميل</th><th>مفعّل</th><th></th></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const [st, cls] = state(c);
                  return (
                    <tr key={c.code}>
                      <td className="head" data-l="الكود"><div><b style={{ color: "#FFC21A" }} dir="ltr">{c.code}</b> <span className={`pill ${cls}`}>{st}</span></div></td>
                      <td data-l="الخصم %" style={{ width: 90 }}><SaveInput saveKey={`cp-${c.code}-p`} value={c.percent} dir="ltr" inputMode="numeric" onSave={(v) => patch(c.code, { percent: Number(v) })} /></td>
                      <td data-l="يبدأ" style={{ width: 160 }}><input className="cell" type="date" value={c.startsAt} onChange={(e) => set(c, { startsAt: e.target.value })} /></td>
                      <td data-l="ينتهي" style={{ width: 160 }}><input className="cell" type="date" value={c.endsAt} onChange={(e) => set(c, { endsAt: e.target.value })} /></td>
                      <td data-l="الاستخدام"><span>{c.used} / </span><SaveInput saveKey={`cp-${c.code}-m`} value={c.maxUses ?? ""} placeholder="بلا حد" dir="ltr" inputMode="numeric" style={{ width: 80, display: "inline-block" }} onSave={(v) => patch(c.code, { maxUses: v === "" ? null : Number(v) })} /></td>
                      <td data-l="مرة لكل عميل"><Switch on={c.oncePerUser} label="مرة واحدة لكل عميل" onChange={(v) => set(c, { oncePerUser: v })} /></td>
                      <td data-l="مفعّل"><Switch on={c.active} label="تفعيل الكوبون" onChange={(v) => set(c, { active: v })} /></td>
                      <td className="nol"><button className="btn sm red" onClick={() => del(c)}>حذف</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <form className="card stack" style={{ flex: "1 1 280px" }} onSubmit={create}>
        <h2>كوبون جديد</h2>
        <label><span className="lbl">الكود</span><input className="in" dir="ltr" required placeholder="مثلاً RAMADAN10" value={n.code} onChange={(e) => setN({ ...n, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "") })} /></label>
        <div className="grid-auto" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          <label><span className="lbl">النسبة %</span><input className="in" dir="ltr" required inputMode="numeric" value={n.percent} onChange={(e) => setN({ ...n, percent: e.target.value.replace(/\D/g, "") })} /></label>
          <label><span className="lbl">حد الاستخدام</span><input className="in" dir="ltr" inputMode="numeric" placeholder="بلا حد" value={n.maxUses} onChange={(e) => setN({ ...n, maxUses: e.target.value.replace(/\D/g, "") })} /></label>
          <label><span className="lbl">من</span><input className="in" type="date" value={n.startsAt} onChange={(e) => setN({ ...n, startsAt: e.target.value })} /></label>
          <label><span className="lbl">إلى</span><input className="in" type="date" value={n.endsAt} onChange={(e) => setN({ ...n, endsAt: e.target.value })} /></label>
        </div>
        <label className="row" style={{ justifyContent: "space-between" }}><span>مرة واحدة لكل عميل</span><Switch on={n.oncePerUser} label="مرة واحدة لكل عميل" onChange={(v) => setN({ ...n, oncePerUser: v })} /></label>
        <button className="btn gold">إنشاء الكوبون</button>
        <p className="muted">الكوبون بيتطبق على كل الطلب، والطلبات الملغية مش بتتحسب من الاستخدام.</p>
      </form>
    </div>
  );
}
