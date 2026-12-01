"use client";
import { useEffect, useMemo, useState } from "react";
import { fmt } from "./ui";

export type CatProduct = { id: string; kind: string; title: string; price: number; active: boolean };
export type Catalog = { key: string; label: string; products: CatProduct[] }[];
export type Scope = { products: string[]; platforms: string[] };

const KIND: Record<string, string> = { offer: "🔥 العروض", base: "💰 الأسعار الأساسية", bundle: "⭐ الباقات" };

/** one-line summary of a scope, for tables and buttons */
export function scopeLabel(s: Scope, catalog: Catalog) {
  if (!s.products.length && !s.platforms.length) return "كل المنتجات";
  const parts = s.platforms.map((k) => "كل " + (catalog.find((p) => p.key === k)?.label.replace(/^[^\s]+\s/, "") ?? k));
  if (s.products.length) parts.push(`${s.products.length} منتج`);
  return parts.join(" + ");
}

/* full-screen picker: search, tick a whole platform, a whole group (offers / base / bundles) or single packages */
export default function ScopePicker({ catalog, value, onClose, onSave }: { catalog: Catalog; value: Scope; onClose: () => void; onSave: (s: Scope) => void }) {
  const [products, setProducts] = useState(new Set(value.products));
  const [platforms, setPlatforms] = useState(new Set(value.platforms));
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Set<string>>(new Set(catalog.filter((p) => p.products.some((x) => value.products.includes(x.id))).map((p) => p.key).concat(catalog[0]?.key ?? "")));
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [onClose]);

  const ql = q.trim().toLowerCase();
  const view = useMemo(() => catalog.map((p) => ({ ...p, products: p.products.filter((x) => !ql || (x.title + " " + x.price + " " + p.label).toLowerCase().includes(ql)) })).filter((p) => p.products.length || !ql), [catalog, ql]);
  const count = platforms.size + products.size;
  const toggle = <T,>(set: Set<T>, v: T, on: boolean) => { const n = new Set(set); if (on) n.add(v); else n.delete(v); return n; };
  const setMany = (ids: string[], on: boolean) => setProducts((s) => { const n = new Set(s); ids.forEach((id) => (on ? n.add(id) : n.delete(id))); return n; });

  return (
    <div className="modal-bg" onClick={onClose} role="presentation">
      <div className="modal" role="dialog" aria-modal="true" aria-label="اختار المنتجات" onClick={(e) => e.stopPropagation()}>
        <header className="row" style={{ justifyContent: "space-between" }}>
          <div><h2>الكوبون يتطبق على إيه؟</h2><p className="muted">علّم منصة كاملة، أو مجموعة، أو باقات معينة</p></div>
          <button className="btn sm" onClick={onClose} aria-label="قفل">✕</button>
        </header>
        <input className="in" autoFocus placeholder="ابحث: 1500، برايم، ببجي..." value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="modal-body">
          {view.map((p) => {
            const whole = platforms.has(p.key), isOpen = open.has(p.key) || !!ql;
            const picked = p.products.filter((x) => products.has(x.id)).length;
            return (
              <section key={p.key} className={`pick-plat${whole ? " on" : ""}`}>
                <div className="pick-head">
                  <label className="pick-check">
                    <input type="checkbox" checked={whole} onChange={(e) => setPlatforms((s) => toggle(s, p.key, e.target.checked))} />
                    <span><b>{p.label}</b> <span className="muted">كل المنتجات ({p.products.length})</span></span>
                  </label>
                  {!whole && picked > 0 && <span className="pill p-new">{picked} مختار</span>}
                  {!ql && <button className="btn sm" onClick={() => setOpen((s) => toggle(s, p.key, !s.has(p.key)))} aria-expanded={isOpen}>{isOpen ? "إخفاء" : "اختيار باقات"}</button>}
                </div>
                {isOpen && !whole && (["offer", "base", "bundle"] as const).map((k) => {
                  const items = p.products.filter((x) => x.kind === k);
                  if (!items.length) return null;
                  const all = items.every((x) => products.has(x.id));
                  return (
                    <div key={k} className="pick-group">
                      <label className="pick-check sub"><input type="checkbox" checked={all} onChange={(e) => setMany(items.map((x) => x.id), e.target.checked)} /><span>{KIND[k]} <span className="muted">· الكل</span></span></label>
                      <div className="pick-grid">
                        {items.map((x) => (
                          <label key={x.id} className={`pick-item${products.has(x.id) ? " on" : ""}${x.active ? "" : " off"}`}>
                            <input type="checkbox" checked={products.has(x.id)} onChange={(e) => setProducts((s) => toggle(s, x.id, e.target.checked))} />
                            <span><b>{x.title}</b><small>{fmt(x.price)}ج{x.active ? "" : " · مخفي"}</small></span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {whole && <p className="muted" style={{ padding: "4px 4px 0" }}>✓ الكوبون على كل منتجات {p.label}، حتى اللي هتضيفها بعدين.</p>}
              </section>
            );
          })}
          {view.length === 0 && <div className="empty">مفيش نتايج</div>}
        </div>
        <footer className="row" style={{ justifyContent: "space-between" }}>
          <button className="btn" onClick={() => { setProducts(new Set()); setPlatforms(new Set()); }}>كل المنتجات (مسح الاختيار)</button>
          <button className="btn gold" onClick={() => onSave({ products: [...products], platforms: [...platforms] })}>{count ? `حفظ (${count})` : "حفظ: كل المنتجات"}</button>
        </footer>
      </div>
    </div>
  );
}
