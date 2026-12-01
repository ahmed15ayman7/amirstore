"use client";
import type { Site } from "@/lib/site";
import { Field, useSiteState } from "./SiteEditors";
import { Switch } from "./ui";
import { GACard, TelegramCard, type IntegrationState } from "./Integrations";

const num = (v: string, d: number) => (v.trim() === "" ? d : Math.max(0, Number(v) || 0));
// datetime-local works in local time; store as an ISO string with the Cairo offset
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 2 * 3600e3).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v + ":00+02:00").toISOString() : null);

export default function SettingsClient({ site: initial, integrations: it }: { site: Site; integrations: IntegrationState }) {
  const { site, set } = useSiteState(initial);
  const c = site.contact, P = site.points;

  return (
    <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
      <TelegramCard bot={it.tgBot} linked={it.tgLinked} />
      <GACard property={it.gaProperty} email={it.gaEmail} hasKey={it.gaKey} />

      <div className="card stack">
        <h2>التواصل</h2>
        <Field label="واتساب الطلبات (بالكود الدولي من غير +)" ltr value={c.wa} onChange={(v) => set("contact", { ...c, wa: v.replace(/\D/g, "") })} />
        <Field label="يوزر التيليجرام (من غير @)" ltr value={c.telegram} onChange={(v) => set("contact", { ...c, telegram: v.replace(/^@/, "") })} />
        <Field label="لينك قناة الواتساب" ltr value={c.channel} onChange={(v) => set("contact", { ...c, channel: v })} />
      </div>

      <div className="card stack">
        <h2>نقاط Bonus</h2>
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 90px" }}><Field label="نقاط لكل 1000ج" ltr value={String(P.per1000)} onChange={(v) => set("points", { ...P, per1000: num(v, 0) })} /></div>
          <div style={{ flex: "1 1 90px" }}><Field label="قيمة النقطة (ج)" ltr value={String(P.value)} onChange={(v) => set("points", { ...P, value: num(v, 1) })} /></div>
          <div style={{ flex: "1 1 90px" }}><Field label="أقل رصيد للاستخدام" ltr value={String(P.min)} onChange={(v) => set("points", { ...P, min: num(v, 0) })} /></div>
        </div>
        <p className="muted">النقاط بتتضاف للعميل لما تأكد الدفع من صفحة الطلبات أو من تيليجرام. حط 0 في «نقاط لكل 1000ج» لو عايز توقف البرنامج.</p>
        <label style={{ display: "block" }}><span className="lbl">عداد العروض ينتهي في (فاضي = مفيش عداد)</span>
          <input className="in" type="datetime-local" value={toLocal(site.offerEndsAt)} onChange={(e) => set("offerEndsAt", fromLocal(e.target.value))} />
        </label>
      </div>

      <div className="card stack">
        <h2>طرق الدفع</h2>
        {site.payments.map((p, i) => (
          <div key={i} className="row" style={{ flexWrap: "nowrap" }}>
            <input className="in" value={p.n} onChange={(e) => set("payments", site.payments.map((x, j) => (j === i ? { ...x, n: e.target.value } : x)))} aria-label="اسم طريقة الدفع" />
            <Switch on={p.on} label="تفعيل طريقة الدفع" onChange={(v) => set("payments", site.payments.map((x, j) => (j === i ? { ...x, on: v } : x)))} />
            <button className="btn sm red" onClick={() => set("payments", site.payments.filter((_, j) => j !== i))}>حذف</button>
          </div>
        ))}
        <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => set("payments", [...site.payments, { n: "طريقة جديدة", on: true }])}>+ طريقة دفع</button>
      </div>
    </div>
  );
}
