"use client";
import { useState } from "react";
import { SaveInput, SaveTextarea, Switch, api, useSaver } from "./ui";
import { ask } from "./dialog";

export type Prod = { id: string; kind: string; coins: number; price: number; sub: string; tag: string; name: string; unit: string; hot: boolean; ask: boolean; active: boolean };
export type Plat = { key: string; label: string; notes: string; unit: string; bundleLabel: string; products: Prod[] };

const KINDS: [string, string][] = [["base", "💰 الأسعار الأساسية"], ["offer", "🔥 العروض"], ["bundle", "⭐ الباقات"]];
const TAGS = ["", "الأوفر", "الأكثر طلباً", "جديد"];

export default function ProductsClient({ plats: initial }: { plats: Plat[] }) {
  const { save, toast } = useSaver();
  const [plats, setPlats] = useState(initial);
  const [pk, setPk] = useState(initial[0]?.key ?? "");
  const [kind, setKind] = useState("base");
  const [newPlat, setNewPlat] = useState<{ key: string; label: string } | null>(null);
  const P = plats.find((p) => p.key === pk) ?? plats[0];
  if (!P) return <div className="card empty">مفيش منصات لسه</div>;
  const rows = P.products.filter((x) => (kind === "bundle" ? x.kind === "bundle" || x.ask : x.kind === kind && !x.ask));

  const upd = (id: string, patch: Partial<Prod>) => setPlats((ps) => ps.map((p) => (p.key !== P.key ? p : { ...p, products: p.products.map((x) => (x.id === id ? { ...x, ...patch } : x)) })));
  const patchProd = (id: string, body: Partial<Prod>) => api(`/api/admin/products/${id}`, "PATCH", body);
  const setNow = (x: Prod, patch: Partial<Prod>) => { upd(x.id, patch); save(`p-${x.id}-${Object.keys(patch)[0]}`, () => patchProd(x.id, patch)); };

  const add = async () => {
    try {
      const d = await api<{ product: Prod }>("/api/admin/products", "POST", { platformKey: P.key, kind });
      setPlats((ps) => ps.map((p) => (p.key === P.key ? { ...p, products: [...p.products, d.product] } : p)));
      toast("اتضافت باقة جديدة، اكتب الكمية والسعر");
    } catch (e) { toast((e as Error).message, true); }
  };
  const del = async (x: Prod) => {
    if (!(await ask(`حذف الباقة ${x.name || x.coins}؟`, { message: "مش هتظهر في الموقع تاني.", ok: "حذف", tone: "danger", icon: "🗑️" }))) return;
    try {
      await api(`/api/admin/products/${x.id}`, "DELETE");
      setPlats((ps) => ps.map((p) => (p.key === P.key ? { ...p, products: p.products.filter((y) => y.id !== x.id) } : p)));
      toast("اتحذفت");
    } catch (e) { toast((e as Error).message, true); }
  };
  const move = async (x: Prod, dir: -1 | 1) => {
    const i = rows.indexOf(x), j = i + dir;
    if (j < 0 || j >= rows.length) return;
    const order = rows.map((r) => r.id);
    [order[i], order[j]] = [order[j], order[i]];
    const others = P.products.filter((p) => !order.includes(p.id));
    const sorted = [...others, ...order.map((id) => P.products.find((p) => p.id === id)!)];
    setPlats((ps) => ps.map((p) => (p.key === P.key ? { ...p, products: sorted } : p)));
    save(`order-${P.key}`, () => api("/api/admin/products", "PATCH", { order: sorted.map((p) => p.id) }));
  };
  const patchPlat = (body: Record<string, unknown>) => api(`/api/admin/platforms/${P.key}`, "PATCH", body);
  const createPlat = async () => {
    if (!newPlat) return;
    try {
      const d = await api<{ platform: Plat }>("/api/admin/platforms", "POST", newPlat);
      setPlats((ps) => [...ps, d.platform]);
      setPk(d.platform.key);
      setNewPlat(null);
      toast("المنصة اتضافت");
    } catch (e) { toast((e as Error).message, true); }
  };

  return (
    <>
      <div className="row">
        <div className="row" role="group" aria-label="المنصة" style={{ flex: "1 1 auto" }}>
          {plats.map((p) => <button key={p.key} className={`chip${p.key === P.key ? " on" : ""}`} onClick={() => setPk(p.key)}>{p.label}</button>)}
        </div>
        <button className="btn" onClick={() => setNewPlat({ key: "", label: "" })}>+ منصة</button>
        <button className="btn gold" onClick={add}>+ باقة جديدة</button>
      </div>
      {newPlat && (
        <div className="card row" style={{ alignItems: "flex-end" }}>
          <label style={{ flex: "1 1 160px" }}><span className="lbl">اسم التاب</span><input className="in" placeholder="مثلاً: 🎯 فري فاير" value={newPlat.label} onChange={(e) => setNewPlat({ ...newPlat, label: e.target.value })} /></label>
          <label style={{ flex: "1 1 140px" }}><span className="lbl">كود قصير بالإنجليزي</span><input className="in" dir="ltr" placeholder="freefire" value={newPlat.key} onChange={(e) => setNewPlat({ ...newPlat, key: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })} /></label>
          <button className="btn gold" onClick={createPlat}>إضافة</button>
          <button className="btn" onClick={() => setNewPlat(null)}>إلغاء</button>
        </div>
      )}

      <div className="cols">
        <div className="card flat-sm" style={{ flex: "2 1 520px", padding: 12 }}>
          <div className="row" role="group" aria-label="نوع الباقة" style={{ marginBottom: 8 }}>
            {KINDS.map(([k, l]) => <button key={k} className={`chip soft${kind === k ? " on" : ""}`} onClick={() => setKind(k)}>{k === "bundle" && P.bundleLabel ? P.bundleLabel : l} <span style={{ opacity: 0.7 }}>{P.products.filter((x) => (k === "bundle" ? x.kind === "bundle" || x.ask : x.kind === k && !x.ask)).length}</span></button>)}
          </div>
          {rows.length === 0 ? <div className="empty">مفيش باقات هنا. دوس «+ باقة جديدة».</div> : (
            <div className="scroll">
              <table className="tbl rt">
                <thead><tr><th>ترتيب</th>{kind === "bundle" && <th>الاسم</th>}<th>الكمية ({P.unit})</th><th>السعر (ج)</th><th>الوصف</th><th>شارة</th><th>ظاهر</th><th></th></tr></thead>
                <tbody>
                  {rows.map((x, i) => (
                    <tr key={x.id} className={x.active ? "" : "off"}>
                      <td className="nol"><div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                        <button className="btn sm" disabled={i === 0} onClick={() => move(x, -1)} aria-label="لفوق">↑</button>
                        <button className="btn sm" disabled={i === rows.length - 1} onClick={() => move(x, 1)} aria-label="لتحت">↓</button>
                      </div></td>
                      {kind === "bundle" && <td data-l="الاسم" style={{ minWidth: 150 }}><SaveInput saveKey={`p-${x.id}-name`} value={x.name} style={{ fontWeight: 800 }} onSave={(v) => patchProd(x.id, { name: v })} /></td>}
                      <td data-l="الكمية" style={{ width: 120 }}><SaveInput saveKey={`p-${x.id}-coins`} value={x.coins} dir="ltr" inputMode="numeric" style={{ fontWeight: 800 }} onSave={(v) => patchProd(x.id, { coins: Number(v) || 0 })} /></td>
                      <td data-l="السعر" style={{ width: 120 }}>{x.ask ? <span className="muted">بيتسأل عليه</span> : <SaveInput saveKey={`p-${x.id}-price`} value={x.price} dir="ltr" inputMode="numeric" style={{ fontWeight: 800, color: "#FFC21A" }} onSave={(v) => patchProd(x.id, { price: Number(v) || 0 })} />}</td>
                      <td data-l="الوصف" style={{ minWidth: 170 }}><SaveInput saveKey={`p-${x.id}-sub`} value={x.sub} placeholder="—" onSave={(v) => patchProd(x.id, { sub: v })} /></td>
                      <td data-l="شارة"><label><span className="sr">الشارة</span>
                        <select className="in" style={{ padding: "6px 8px", width: 130 }} value={x.tag} onChange={(e) => setNow(x, { tag: e.target.value, hot: !!e.target.value })}>
                          {TAGS.map((t) => <option key={t} value={t}>{t || "بدون"}</option>)}
                        </select></label></td>
                      <td data-l="ظاهر في الموقع"><Switch on={x.active} label="إظهار الباقة" onChange={(v) => setNow(x, { active: v })} /></td>
                      <td className="nol"><button className="btn sm red" onClick={() => del(x)}>حذف</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card stack" style={{ flex: "1 1 280px" }}>
          <h2>إعدادات المنصة</h2>
          <label><span className="lbl">اسم التاب</span><SaveInput className="in" saveKey={`pl-${P.key}-label`} value={P.label} onSave={(v) => patchPlat({ label: v })} /></label>
          <label><span className="lbl">الوحدة (كوين، شدة...)</span><SaveInput className="in" saveKey={`pl-${P.key}-unit`} value={P.unit} onSave={(v) => patchPlat({ unit: v })} /></label>
          <label><span className="lbl">اسم تاب الباقات</span><SaveInput className="in" saveKey={`pl-${P.key}-bl`} value={P.bundleLabel} placeholder="⭐ باقات اللاعبين" onSave={(v) => patchPlat({ bundleLabel: v })} /></label>
          <label><span className="lbl">الملاحظات (سطر لكل ملاحظة)</span><SaveTextarea saveKey={`pl-${P.key}-notes`} value={P.notes} rows={4} onSave={(v) => patchPlat({ notes: v })} /></label>
          <p className="muted">أي تعديل هنا بيظهر على الموقع فورًا. الباقات المخفية بتفضل محفوظة هنا.</p>
        </div>
      </div>
    </>
  );
}
