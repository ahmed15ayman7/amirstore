"use client";
import { useEffect, useRef, useState } from "react";
import { api, useSaver } from "./ui";
import { ask } from "./dialog";

export type IntegrationState = { tgBot: string; tgLinked: boolean; gaProperty: string; gaEmail: string; gaKey: boolean };

/* Telegram: paste the token → the bot gives a code to send → linked. Order messages come with status buttons. */
export function TelegramCard({ bot: bot0, linked: linked0 }: { bot: string; linked: boolean }) {
  const { toast } = useSaver();
  const [bot, setBot] = useState(bot0);
  const [linked, setLinked] = useState(linked0);
  const [token, setToken] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(poll.current), []);

  const connect = async () => {
    setBusy(true);
    try {
      const d = await api<{ bot: string; link: string; webhook: boolean; note: string }>("/api/admin/telegram", "POST", { action: "connect", token });
      setBot(d.bot); setCode(d.link); setLinked(false); setToken(""); setNote(d.webhook ? "" : d.note);
      clearInterval(poll.current);
      poll.current = setInterval(async () => {
        const s = await api<{ linked: boolean }>("/api/admin/telegram", "POST", { action: "status" }).catch(() => null);
        if (s?.linked) { clearInterval(poll.current); setLinked(true); setCode(""); toast("تيليجرام اتربط ✓"); }
      }, 3000);
    } catch (e) { toast((e as Error).message, true); }
    setBusy(false);
  };
  const test = async () => { try { await api("/api/admin/telegram", "POST", { action: "test" }); toast("الرسالة وصلت على تيليجرام ✓"); } catch (e) { toast((e as Error).message, true); } };
  const disconnect = async () => {
    if (!(await ask("فصل بوت تيليجرام؟", { message: "إشعارات الطلبات هتقف لحد ما تربطه تاني.", ok: "فصل", tone: "danger", icon: "🔌" }))) return;
    await api("/api/admin/telegram", "POST", { action: "disconnect" }).catch(() => {});
    setBot(""); setLinked(false); setCode("");
  };

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2>إشعارات تيليجرام</h2>
        <span className={`pill ${linked ? "p-ok" : "p-bad"}`}>{linked ? `متصل · @${bot}` : bot ? "مستني الربط" : "مش متصل"}</span>
      </div>
      <p className="muted">كل طلب جديد بيوصلك على تيليجرام بالتفاصيل، ومعاه أزرار «✅ اتدفع» و«🚚 اتشحن» و«❌ إلغاء» بتغيّر حالة الطلب من غير ما تفتح اللوحة، وزرار يفتح واتساب العميل.</p>

      {!linked && !code && (
        <>
          <ol className="muted" style={{ margin: 0, paddingInlineStart: 18, lineHeight: 1.9 }}>
            <li>افتح <a href="https://t.me/BotFather" target="_blank" rel="noopener">@BotFather</a> على تيليجرام وابعت <b dir="ltr">/newbot</b> واختار اسم للبوت.</li>
            <li>هيبعتلك توكن شكله <span dir="ltr">123456:ABC...</span>، انسخه وحطه هنا ودوس «ربط».</li>
          </ol>
          <label><span className="lbl">توكن البوت</span><input className="in" dir="ltr" autoComplete="off" placeholder="123456789:AAH..." value={token} onChange={(e) => setToken(e.target.value.trim())} /></label>
          <button className="btn gold" disabled={busy || !token} onClick={connect} style={{ alignSelf: "flex-start" }}>{busy ? "لحظة..." : "ربط"}</button>
        </>
      )}

      {code && (
        <div className="stack" style={{ background: "#0d0d10", borderRadius: 12, padding: 14 }}>
          <b>خطوة أخيرة:</b>
          <p>افتح البوت <a href={`https://t.me/${bot}?start=${code}`} target="_blank" rel="noopener" dir="ltr">@{bot}</a> ودوس Start، أو ابعتله الرقم ده:</p>
          <b style={{ fontSize: 30, letterSpacing: 6, color: "#FFC21A", textAlign: "center" }} dir="ltr">{code}</b>
          <a className="btn gold" href={`https://t.me/${bot}?start=${code}`} target="_blank" rel="noopener">افتح البوت في تيليجرام</a>
          <p className="muted">الصفحة هتتحدث لوحدها أول ما يتربط.</p>
          {note && <p style={{ color: "#fca5a5", fontSize: 13 }}>⚠️ {note}</p>}
        </div>
      )}

      {linked && (
        <div className="row">
          <button className="btn" onClick={test}>رسالة تجربة</button>
          <button className="btn" onClick={() => { setLinked(false); setCode(""); }}>ربط شات تاني</button>
          <button className="btn red" onClick={disconnect}>فصل</button>
        </div>
      )}
    </div>
  );
}

/* Google Analytics: upload the service-account JSON, type the property number, test */
export function GACard({ property: p0, email: e0, hasKey: k0 }: { property: string; email: string; hasKey: boolean }) {
  const { toast } = useSaver();
  const [email, setEmail] = useState(e0);
  const [hasKey, setHasKey] = useState(k0);
  const [prop, setProp] = useState(p0);
  const [status, setStatus] = useState<"" | "ok" | "bad">("");
  const [busy, setBusy] = useState(false);

  const upload = async (f?: File) => {
    if (!f) return;
    try {
      const d = await api<{ email: string }>("/api/admin/ga", "POST", { action: "key", json: await f.text() });
      setEmail(d.email); setHasKey(true); toast("المفتاح اترفع ✓");
    } catch (e) { toast((e as Error).message, true); }
  };
  const saveProp = async () => { try { await api("/api/admin/ga", "POST", { action: "property", id: prop }); toast("✓ اتحفظ"); } catch (e) { toast((e as Error).message, true); } };
  const test = async () => {
    setBusy(true);
    try {
      if (prop !== p0) await api("/api/admin/ga", "POST", { action: "property", id: prop });
      const d = await api<{ today: number; views: number }>("/api/admin/ga", "POST", { action: "test" });
      setStatus("ok"); toast(`متصل ✓ زوار النهارده: ${d.today}`);
    } catch (e) { setStatus("bad"); toast((e as Error).message, true); }
    setBusy(false);
  };

  return (
    <div className="card stack">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2>Google Analytics داخل اللوحة</h2>
        <span className={`pill ${status === "ok" ? "p-ok" : status === "bad" ? "p-bad" : hasKey && prop ? "p-paid" : "p-bad"}`}>{status === "ok" ? "متصل" : status === "bad" ? "فيه مشكلة" : hasKey && prop ? "جاهز للاختبار" : "مش متصل"}</span>
      </div>
      <p className="muted">علشان الزوار ومصادر الزيارات تظهر في «نظرة عامة». الكود بتاع التتبع شغال على الموقع أصلًا، ده بس علشان اللوحة تقرا الأرقام.</p>
      <ol className="muted" style={{ margin: 0, paddingInlineStart: 18, lineHeight: 1.9 }}>
        <li>في <a href="https://console.cloud.google.com/apis/library/analyticsdata.googleapis.com" target="_blank" rel="noopener">Google Cloud</a> فعّل «Google Analytics Data API».</li>
        <li>من IAM ← Service Accounts اعمل حساب جديد، وبعدين Keys ← Add key ← JSON، وهينزل ملف.</li>
        <li>ارفع الملف هنا.</li>
        <li>في Google Analytics ← Admin ← Property access management ضيف إيميل الحساب{email ? <> (<b dir="ltr">{email}</b>)</> : ""} كـ Viewer.</li>
        <li>اكتب رقم الـ Property (من Admin ← Property details) ودوس «اختبار».</li>
      </ol>
      <label className="drop">
        <input type="file" accept="application/json,.json" className="sr" onChange={(e) => upload(e.target.files?.[0])} />
        {hasKey ? <span>✓ المفتاح مرفوع{email ? <> · <span dir="ltr">{email}</span></> : ""} · دوس تغيّره</span> : "ارفع ملف المفتاح (JSON)"}
      </label>
      <div className="row" style={{ alignItems: "flex-end" }}>
        <label style={{ flex: "1 1 160px" }}><span className="lbl">رقم الـ Property</span><input className="in" dir="ltr" inputMode="numeric" placeholder="123456789" value={prop} onChange={(e) => setProp(e.target.value.replace(/\D/g, ""))} onBlur={() => prop && prop !== p0 && saveProp()} /></label>
        <button className="btn gold" disabled={busy || !hasKey || !prop} onClick={test}>{busy ? "لحظة..." : "اختبار"}</button>
      </div>
    </div>
  );
}
