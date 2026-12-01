"use client";
import { useState } from "react";
import type { Site } from "@/lib/site";
import { Field, useSiteState } from "./SiteEditors";
import { Switch, api, useSaver } from "./ui";

type Sec = { tgChat: string; tgTokenSet: boolean; gaProperty: string; gaClientEmail: string; gaKeySet: boolean };
const num = (v: string, d: number) => (v.trim() === "" ? d : Math.max(0, Number(v) || 0));
// datetime-local works in local time; store as an ISO string with the Cairo offset
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 2 * 3600e3).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? new Date(v + ":00+02:00").toISOString() : null);

export default function SettingsClient({ site: initial, secrets }: { site: Site; secrets: Sec }) {
  const { site, set } = useSiteState(initial);
  const { toast } = useSaver();
  const [sec, setSec] = useState({ tgToken: "", tgChat: secrets.tgChat, gaProperty: secrets.gaProperty, gaClientEmail: secrets.gaClientEmail, gaPrivateKey: "" });
  const [busy, setBusy] = useState(false);
  const c = site.contact, P = site.points;

  const saveSecrets = async () => {
    setBusy(true);
    const body: Record<string, string> = { tgChat: sec.tgChat, gaProperty: sec.gaProperty, gaClientEmail: sec.gaClientEmail };
    if (sec.tgToken) body.tgToken = sec.tgToken;
    if (sec.gaPrivateKey) body.gaPrivateKey = sec.gaPrivateKey;
    try { await api("/api/admin/site", "PATCH", { secrets: body }); toast("✓ اتحفظ"); setSec({ ...sec, tgToken: "", gaPrivateKey: "" }); }
    catch (e) { toast((e as Error).message, true); }
    setBusy(false);
  };
  const testTg = async () => {
    try { await api("/api/admin/telegram", "POST"); toast("الرسالة اتبعتت على تيليجرام ✓"); }
    catch (e) { toast((e as Error).message, true); }
  };

  return (
    <div className="grid-auto" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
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
        <p className="muted">النقاط بتتضاف للعميل لما تأكد الدفع من صفحة الطلبات. حط 0 في «نقاط لكل 1000ج» لو عايز توقف البرنامج.</p>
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

      <div className="card stack">
        <h2>إشعار تيليجرام بالطلب الجديد</h2>
        <p className="muted">اعمل بوت من @BotFather وخد التوكن، وابعت للبوت أي رسالة، وبعدين حط رقم الشات بتاعك (من @userinfobot).</p>
        <Field label={`توكن البوت ${secrets.tgTokenSet ? "(محفوظ، اكتب جديد لو عايز تغيّره)" : ""}`} ltr value={sec.tgToken} placeholder={secrets.tgTokenSet ? "••••••••" : "123456:ABC..."} onChange={(v) => setSec({ ...sec, tgToken: v })} />
        <Field label="رقم الشات" ltr value={sec.tgChat} onChange={(v) => setSec({ ...sec, tgChat: v })} />
        <div className="row"><button className="btn gold" disabled={busy} onClick={saveSecrets}>حفظ</button><button className="btn" onClick={testTg}>رسالة تجربة</button></div>
      </div>

      <div className="card stack">
        <h2>Google Analytics داخل اللوحة</h2>
        <p className="muted">علشان أرقام الزوار تظهر في «نظرة عامة»: اعمل Service Account في Google Cloud، وضيف إيميله كـ Viewer في GA، وحط هنا رقم الـ Property والإيميل والمفتاح.</p>
        <Field label="GA Property ID (أرقام بس)" ltr value={sec.gaProperty} onChange={(v) => setSec({ ...sec, gaProperty: v.replace(/\D/g, "") })} />
        <Field label="Service account email" ltr value={sec.gaClientEmail} onChange={(v) => setSec({ ...sec, gaClientEmail: v })} />
        <Field label={`Private key ${secrets.gaKeySet ? "(محفوظ)" : ""}`} ltr area rows={3} value={sec.gaPrivateKey} placeholder="-----BEGIN PRIVATE KEY-----..." onChange={(v) => setSec({ ...sec, gaPrivateKey: v })} />
        <button className="btn gold" disabled={busy} onClick={saveSecrets} style={{ alignSelf: "flex-start" }}>حفظ</button>
      </div>

    </div>
  );
}
