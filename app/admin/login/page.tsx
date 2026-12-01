"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const r = await fetch("/api/admin/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: u, password: p }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setErr(d.error || "حصل خطأ، جرّب تاني");
    router.replace("/admin");
    router.refresh();
  };

  return (
    <div className="adm" style={{ alignItems: "center", justifyContent: "center", padding: 16 }}>
      <form onSubmit={submit} className="card stack" style={{ width: "min(380px, 100%)", padding: 26 }}>
        <div className="adm-brand" style={{ justifyContent: "center", marginBottom: 6 }}>
          <div className="adm-logo">A</div>
          <div><b style={{ fontFamily: "Lalezar", fontSize: 24, color: "#FFC21A", fontWeight: 400, display: "block", lineHeight: 1 }}>Amir Store</b><span className="muted">لوحة التحكم</span></div>
        </div>
        <label><span className="lbl">اسم المستخدم</span><input className="in" dir="ltr" autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} required /></label>
        <label><span className="lbl">كلمة السر</span><input className="in" dir="ltr" type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} required /></label>
        {err && <div role="alert" style={{ color: "#fca5a5", fontWeight: 700, fontSize: 13 }}>{err}</div>}
        <button className="btn gold" disabled={busy}>{busy ? "لحظة..." : "دخول"}</button>
      </form>
    </div>
  );
}
