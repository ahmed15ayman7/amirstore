"use client";
import { useState } from "react";
import type { Site } from "@/lib/site";
import { Field, LinesField, ListEditor, Upload, useSiteState } from "./SiteEditors";
import { SaveInput, SaveTextarea, api, useSaver } from "./ui";
import { ask } from "./dialog";

type Faq = { id: number; question: string; answer: string };
type Svc = { id: number; emoji: string; title: string; desc: string; tab: string };
const TABS: [string, string][] = [["hero", "الواجهة"], ["marquee", "الشريط المتحرك"], ["features", "المميزات"], ["steps", "خطوات الطلب"], ["about", "ليه إحنا"], ["services", "الخدمات"], ["faq", "الأسئلة الشائعة"]];

export default function ContentClient({ site: initial, faq: faq0, services: svc0, plats }: { site: Site; faq: Faq[]; services: Svc[]; plats: { key: string; label: string }[] }) {
  const { site, set } = useSiteState(initial);
  const [tab, setTab] = useState("hero");
  return (
    <>
      <div className="row" role="group" aria-label="أجزاء الصفحة">
        {TABS.map(([k, l]) => <button key={k} className={`chip soft${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      {tab === "hero" && (
        <div className="card stack">
          <h2>الواجهة الرئيسية</h2>
          <Field label="الجملة اللي فوق العنوان" value={site.hero.pill} onChange={(v) => set("hero", { ...site.hero, pill: v })} />
          <div className="row" style={{ alignItems: "flex-start" }}>
            <div style={{ flex: "1 1 240px" }}><Field label="العنوان - السطر الأول" value={site.hero.line1} onChange={(v) => set("hero", { ...site.hero, line1: v })} /></div>
            <div style={{ flex: "1 1 240px" }}><Field label="العنوان - السطر الدهبي" value={site.hero.line2} onChange={(v) => set("hero", { ...site.hero, line2: v })} /></div>
          </div>
          <Field label="الوصف" area value={site.hero.lead} onChange={(v) => set("hero", { ...site.hero, lead: v })} />
          <Upload label="فيديو الخلفية (MP4 لحد 4 ميجا)" accept="video/mp4" value={site.hero.video === "/hero.mp4" ? "" : site.hero.video} onChange={(u) => set("hero", { ...site.hero, video: u || "/hero.mp4" })} />
        </div>
      )}

      {tab === "marquee" && (
        <div className="card stack">
          <h2>الشريط المتحرك</h2>
          <LinesField label="جملة في كل سطر" rows={10} items={site.marquee} onChange={(v) => set("marquee", v)} />
        </div>
      )}

      {tab === "features" && (
        <div className="card stack">
          <h2>المميزات (الكروت اللي تحت الشريط)</h2>
          <ListEditor items={site.features} onChange={(v) => set("features", v)} blank={{ ic: "⭐", h: "", p: "" }} title={(it) => it.h || "ميزة جديدة"}
            fields={[{ k: "ic", label: "إيموجي", width: "0 0 90px" }, { k: "h", label: "العنوان" }, { k: "p", label: "الوصف", area: true, width: "1 1 100%" }]} />
        </div>
      )}

      {tab === "steps" && (
        <div className="card stack">
          <h2>خطوات الطلب</h2>
          <ListEditor items={site.steps} onChange={(v) => set("steps", v)} blank={{ ic: "✅", h: "", p: "" }} title={(it, i) => `الخطوة ${i + 1}: ${it.h}`}
            fields={[{ k: "ic", label: "إيموجي", width: "0 0 90px" }, { k: "h", label: "العنوان" }, { k: "p", label: "الوصف", area: true, width: "1 1 100%" }]} />
        </div>
      )}

      {tab === "about" && (
        <div className="card stack">
          <h2>ليه إحنا</h2>
          <Field label="العنوان (كلمة «عيلة» بتتلوّن دهبي)" value={site.about.title} onChange={(v) => set("about", { ...site.about, title: v })} />
          <Field label="الفقرة الأولى" area value={site.about.p1} onChange={(v) => set("about", { ...site.about, p1: v })} />
          <Field label="الفقرة التانية" area value={site.about.p2} onChange={(v) => set("about", { ...site.about, p2: v })} />
          <Field label="لينك بوست الضمان" ltr value={site.about.guaranteeUrl} onChange={(v) => set("about", { ...site.about, guaranteeUrl: v })} />
          <h2 style={{ marginTop: 8 }}>علامات الثقة (✓)</h2>
          <ListEditor items={site.checks.map((c) => ({ b: c.b, s: c.s }))} onChange={(v) => set("checks", v.map((c) => ({ ...c, ltr: /^[\x00-\x7F+ ·]+$/.test(c.s) })))} blank={{ b: "", s: "" }} title={(it) => it.b || "علامة جديدة"}
            fields={[{ k: "b", label: "العنوان" }, { k: "s", label: "التفاصيل" }]} />
        </div>
      )}

      {tab === "services" && <Services rows={svc0} plats={plats} />}
      {tab === "faq" && <FaqEditor rows={faq0} />}
    </>
  );
}

function Services({ rows: initial, plats }: { rows: Svc[]; plats: { key: string; label: string }[] }) {
  const { toast, save } = useSaver();
  const [rows, setRows] = useState(initial);
  const p = (id: number, body: Partial<Svc>) => api("/api/admin/rows/services", "PATCH", { id, ...body });
  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}><h2>كروت الخدمات</h2>
        <button className="btn sm gold" onClick={async () => { try { const d = await api<{ row: Svc }>("/api/admin/rows/services", "POST"); setRows([...rows, d.row]); } catch (e) { toast((e as Error).message, true); } }}>+ خدمة</button>
      </div>
      {rows.map((s, i) => (
        <div key={s.id} className="stack" style={{ border: "1px solid #26262c", borderRadius: 12, padding: 12 }}>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label style={{ flex: "0 0 80px" }}><span className="lbl">إيموجي</span><SaveInput className="in" saveKey={`sv-${s.id}-e`} value={s.emoji} onSave={(v) => p(s.id, { emoji: v })} /></label>
            <label style={{ flex: "1 1 200px" }}><span className="lbl">العنوان</span><SaveInput className="in" saveKey={`sv-${s.id}-t`} value={s.title} onSave={(v) => p(s.id, { title: v })} /></label>
            <label style={{ flex: "0 0 170px" }}><span className="lbl">بيفتح أسعار</span>
              <select className="in" value={s.tab} onChange={(e) => { const tab = e.target.value; setRows(rows.map((x) => (x.id === s.id ? { ...x, tab } : x))); save(`sv-${s.id}-tab`, () => p(s.id, { tab })); }}>
                {plats.map((pl) => <option key={pl.key} value={pl.key}>{pl.label}</option>)}
              </select>
            </label>
            <div className="row" style={{ gap: 4 }}>
              <button className="btn sm" disabled={i === 0} onClick={() => { const a = rows.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; setRows(a); save("sv-order", () => api("/api/admin/rows/services", "PATCH", { order: a.map((x) => x.id) })); }} aria-label="لفوق">↑</button>
              <button className="btn sm red" onClick={async () => { if (!(await ask("حذف الخدمة؟", { message: "هتختفي من الموقع على طول.", ok: "حذف", tone: "danger", icon: "🗑️" }))) return; await api(`/api/admin/rows/services?id=${s.id}`, "DELETE").catch(() => {}); setRows(rows.filter((x) => x.id !== s.id)); }}>حذف</button>
            </div>
          </div>
          <label><span className="lbl">الوصف</span><SaveInput className="in" saveKey={`sv-${s.id}-d`} value={s.desc} onSave={(v) => p(s.id, { desc: v })} /></label>
        </div>
      ))}
    </div>
  );
}

function FaqEditor({ rows: initial }: { rows: Faq[] }) {
  const { toast, save } = useSaver();
  const [rows, setRows] = useState(initial);
  const p = (id: number, body: Partial<Faq>) => api("/api/admin/rows/faq", "PATCH", { id, ...body });
  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}><h2>الأسئلة الشائعة</h2>
        <button className="btn sm gold" onClick={async () => { try { const d = await api<{ row: Faq }>("/api/admin/rows/faq", "POST"); setRows([...rows, d.row]); } catch (e) { toast((e as Error).message, true); } }}>+ سؤال</button>
      </div>
      {rows.map((f, i) => (
        <div key={f.id} className="stack" style={{ border: "1px solid #26262c", borderRadius: 12, padding: 12 }}>
          <div className="row" style={{ alignItems: "flex-end" }}>
            <label style={{ flex: "1 1 260px" }}><span className="lbl">السؤال</span><SaveInput className="in" saveKey={`fq-${f.id}-q`} value={f.question} style={{ fontWeight: 700 }} onSave={(v) => p(f.id, { question: v })} /></label>
            <div className="row" style={{ gap: 4 }}>
              <button className="btn sm" disabled={i === 0} onClick={() => { const a = rows.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; setRows(a); save("fq-order", () => api("/api/admin/rows/faq", "PATCH", { order: a.map((x) => x.id) })); }} aria-label="لفوق">↑</button>
              <button className="btn sm red" onClick={async () => { if (!(await ask("حذف السؤال؟", { message: "هيختفي من الأسئلة الشائعة على طول.", ok: "حذف", tone: "danger", icon: "🗑️" }))) return; await api(`/api/admin/rows/faq?id=${f.id}`, "DELETE").catch(() => {}); setRows(rows.filter((x) => x.id !== f.id)); }}>حذف</button>
            </div>
          </div>
          <label><span className="lbl">الإجابة</span><SaveTextarea saveKey={`fq-${f.id}-a`} value={f.answer} rows={2} onSave={(v) => p(f.id, { answer: v })} /></label>
        </div>
      ))}
    </div>
  );
}
