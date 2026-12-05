"use client";
import { useState } from "react";
import { SaveInput, Switch, api, useSaver } from "./ui";
import { ask } from "./dialog";
import ScopePicker, { scopeLabel, type Catalog, type Scope } from "./ScopePicker";

export type { Catalog };
export type Coup = { code: string; percent: number; amount: number; startsAt: string; endsAt: string; maxUses: number | null; oncePerUser: boolean; active: boolean; used: number } & Scope;

const state = (c: Coup) => {
  const today = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10);
  if (!c.active) return ["موقوف", "p-bad"];
  if (c.endsAt && c.endsAt < today) return ["انتهى", "p-bad"];
  if (c.startsAt && c.startsAt > today) return ["لسه مبدأش", "p-paid"];
  if (c.maxUses != null && c.used >= c.maxUses) return ["خلص", "p-bad"];
  return ["شغال", "p-ok"];
};
const EMPTY = { code: "", type: "percent" as "percent" | "fixed", percent: "10", amount: "50", startsAt: "", endsAt: "", maxUses: "", oncePerUser: true, products: [] as string[], platforms: [] as string[] };

export default function CouponsClient({ rows: initial, catalog }: { rows: Coup[]; catalog: Catalog }) {
  const { save, toast } = useSaver();
  const [rows, setRows] = useState(initial);
  const [n, setN] = useState(EMPTY);
  const [some, setSome] = useState(false);
  const [picker, setPicker] = useState<null | { code?: string; value: Scope }>(null);
  const patch = (code: string, body: Record<string, unknown>) => api(`/api/admin/coupons/${encodeURIComponent(code)}`, "PATCH", body);
  const set = (c: Coup, p: Partial<Coup>) => {
    setRows((r) => r.map((x) => (x.code === c.code ? { ...x, ...p } : x)));
    save(`cp-${c.code}-${Object.keys(p)[0]}`, () => patch(c.code, p));
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (some && !n.products.length && !n.platforms.length) return toast("اختار المنتجات الأول، أو خليه على كل المنتجات", true);
    try {
      const d = await api<{ coupon: Coup }>("/api/admin/coupons", "POST", some ? n : { ...n, products: [], platforms: [] });
      setRows((r) => [d.coupon, ...r]);
      setN(EMPTY); setSome(false);
      toast(`الكوبون ${d.coupon.code} اتعمل`);
    } catch (err) { toast((err as Error).message, true); }
  };
  const del = async (c: Coup) => {
    if (!(await ask(`حذف الكوبون ${c.code}؟`, { message: "العملاء مش هيقدروا يستخدموه تاني.", ok: "حذف", tone: "danger", icon: "🗑️" }))) return;
    try { await api(`/api/admin/coupons/${encodeURIComponent(c.code)}`, "DELETE"); setRows((r) => r.filter((x) => x.code !== c.code)); }
    catch (err) { toast((err as Error).message, true); }
  };
  // switch a coupon between percent and fixed, keeping the number typed in when it fits
  const setType = (c: Coup, fixed: boolean) => {
    if (fixed === c.amount > 0) return;
    const p = fixed ? { amount: Math.max(1, c.percent || 1), percent: 0 } : { percent: Math.min(90, Math.max(1, c.amount)), amount: 0 };
    setRows((r) => r.map((x) => (x.code === c.code ? { ...x, ...p } : x)));
    save(`cp-${c.code}-v`, () => patch(c.code, fixed ? { amount: p.amount } : { percent: p.percent }));
    toast(fixed ? "الكوبون بقى بمبلغ ثابت، عدّل المبلغ" : "الكوبون بقى بنسبة، عدّل النسبة");
  };
  const savePicked = (s: Scope) => {
    if (picker?.code) {
      const c = rows.find((x) => x.code === picker.code)!;
      set(c, s);
      toast(`الكوبون ${c.code}: ${scopeLabel(s, catalog)}`);
    } else {
      setN({ ...n, ...s });
      if (!s.products.length && !s.platforms.length) setSome(false);
    }
    setPicker(null);
  };

  return (
    <div className="cols">
      <div className="card flat-sm" style={{ flex: "2 1 560px", padding: 6 }}>
        {rows.length === 0 ? <div className="empty">مفيش كوبونات لسه</div> : (
          <div className="scroll">
            <table className="tbl rt">
              <thead><tr><th>الكود</th><th>الخصم</th><th>يتطبق على</th><th>ينتهي</th><th>الاستخدام</th><th>مرة لكل عميل</th><th>مفعّل</th><th></th></tr></thead>
              <tbody>
                {rows.map((c) => {
                  const [st, cls] = state(c);
                  return (
                    <tr key={c.code}>
                      <td className="head" data-l="الكود"><div><b style={{ color: "#FFC21A" }} dir="ltr">{c.code}</b> <span className={`pill ${cls}`}>{st}</span></div></td>
                      <td data-l="الخصم" style={{ width: 150 }}>
                        <div className="deal">
                          <SaveInput key={c.amount > 0 ? "a" : "p"} saveKey={`cp-${c.code}-v`} value={c.amount > 0 ? c.amount : c.percent} dir="ltr" inputMode="numeric" aria-label="قيمة الخصم"
                            onSave={(v) => { const n = Number(v); setRows((r) => r.map((x) => (x.code === c.code ? (c.amount > 0 ? { ...x, amount: n } : { ...x, percent: n }) : x))); return patch(c.code, c.amount > 0 ? { amount: n } : { percent: n }); }} />
                          <div className="seg mini" role="radiogroup" aria-label="نوع الخصم">
                            <button type="button" role="radio" aria-checked={!c.amount} className={!c.amount ? "on" : ""} onClick={() => setType(c, false)}>%</button>
                            <button type="button" role="radio" aria-checked={c.amount > 0} className={c.amount > 0 ? "on" : ""} onClick={() => setType(c, true)}>ج</button>
                          </div>
                        </div>
                      </td>
                      <td data-l="يتطبق على"><button className="scope-btn" onClick={() => setPicker({ code: c.code, value: { products: c.products, platforms: c.platforms } })} title="تعديل المنتجات">🎯 {scopeLabel(c, catalog)}</button></td>
                      <td data-l="ينتهي" style={{ width: 150 }}><input className="cell" type="date" value={c.endsAt} onChange={(e) => set(c, { endsAt: e.target.value })} aria-label="تاريخ الانتهاء" /></td>
                      <td data-l="الاستخدام"><span>{c.used} / </span><SaveInput saveKey={`cp-${c.code}-m`} value={c.maxUses ?? ""} placeholder="∞" dir="ltr" inputMode="numeric" style={{ width: 60, display: "inline-block" }} onSave={(v) => patch(c.code, { maxUses: v === "" ? null : Number(v) })} /></td>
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

      <form className="card stack" style={{ flex: "1 1 300px" }} onSubmit={create}>
        <h2>كوبون جديد</h2>
        <label><span className="lbl">الكود</span><input className="in" dir="ltr" required placeholder="مثلاً RAMADAN10" value={n.code} onChange={(e) => setN({ ...n, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "") })} /></label>
        <div>
          <span className="lbl">نوع الخصم</span>
          <div className="seg" role="radiogroup" aria-label="نوع الخصم">
            <button type="button" role="radio" aria-checked={n.type === "percent"} className={n.type === "percent" ? "on" : ""} onClick={() => setN({ ...n, type: "percent" })}>نسبة %</button>
            <button type="button" role="radio" aria-checked={n.type === "fixed"} className={n.type === "fixed" ? "on" : ""} onClick={() => setN({ ...n, type: "fixed" })}>مبلغ ثابت (جنيه)</button>
          </div>
        </div>
        <div className="grid-auto" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
          <label>
            <span className="lbl">{n.type === "fixed" ? "المبلغ (جنيه)" : "النسبة %"}</span>
            {n.type === "fixed"
              ? <input className="in" dir="ltr" required inputMode="numeric" placeholder="مثلاً 50" value={n.amount} onChange={(e) => setN({ ...n, amount: e.target.value.replace(/\D/g, "") })} />
              : <input className="in" dir="ltr" required inputMode="numeric" placeholder="مثلاً 10" value={n.percent} onChange={(e) => setN({ ...n, percent: e.target.value.replace(/\D/g, "") })} />}
          </label>
          <label><span className="lbl">حد الاستخدام</span><input className="in" dir="ltr" inputMode="numeric" placeholder="بلا حد" value={n.maxUses} onChange={(e) => setN({ ...n, maxUses: e.target.value.replace(/\D/g, "") })} /></label>
          <label><span className="lbl">من</span><input className="in" type="date" value={n.startsAt} onChange={(e) => setN({ ...n, startsAt: e.target.value })} /></label>
          <label><span className="lbl">إلى</span><input className="in" type="date" value={n.endsAt} onChange={(e) => setN({ ...n, endsAt: e.target.value })} /></label>
        </div>
        <div>
          <span className="lbl">يتطبق على</span>
          <div className="seg" role="radiogroup" aria-label="الكوبون يتطبق على">
            <button type="button" role="radio" aria-checked={!some} className={!some ? "on" : ""} onClick={() => setSome(false)}>كل المنتجات</button>
            <button type="button" role="radio" aria-checked={some} className={some ? "on" : ""} onClick={() => { setSome(true); if (!n.products.length && !n.platforms.length) setPicker({ value: { products: [], platforms: [] } }); }}>منتجات معينة</button>
          </div>
          {some && (
            <button type="button" className="scope-btn" style={{ marginTop: 8, maxWidth: "100%" }} onClick={() => setPicker({ value: { products: n.products, platforms: n.platforms } })}>
              🎯 {n.products.length || n.platforms.length ? scopeLabel(n, catalog) : "اختار المنتجات..."} · تعديل
            </button>
          )}
        </div>
        <label className="row" style={{ justifyContent: "space-between" }}><span>مرة واحدة لكل عميل</span><Switch on={n.oncePerUser} label="مرة واحدة لكل عميل" onChange={(v) => setN({ ...n, oncePerUser: v })} /></label>
        <button className="btn gold">إنشاء الكوبون</button>
        <p className="muted">الخصم بيتحسب على المنتجات المختارة بس. المبلغ الثابت عمره ما يزيد عن سعرها. العميل بيستخدم كود واحد بس في الطلب، والطلبات الملغية مش بتتحسب من الاستخدام.</p>
      </form>

      {picker && <ScopePicker catalog={catalog} value={picker.value} onClose={() => setPicker(null)} onSave={savePicked} />}
    </div>
  );
}
