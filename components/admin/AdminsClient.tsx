"use client";
import { useMemo, useState } from "react";
import { Switch, api, fmtDate, useSaver } from "./ui";
import { askText } from "./dialog";

type Adm = { id: string; name: string; username: string; role: string; active: boolean };
type Log = { id: number; who: string; action: string; at: string };

export default function AdminsClient({ meId, admins: initial, log }: { meId: string; admins: Adm[]; log: Log[] }) {
  const { toast } = useSaver();
  const [admins, setAdmins] = useState(initial);
  const [n, setN] = useState({ name: "", username: "", password: "", role: "staff" });
  const [who, setWho] = useState("");
  const [q, setQ] = useState("");
  const people = useMemo(() => [...new Set(log.map((l) => l.who))], [log]);
  const shown = log.filter((l) => (!who || l.who === who) && (!q || l.action.includes(q)));

  const patch = async (a: Adm, body: Record<string, unknown>) => {
    const prev = admins;
    setAdmins((x) => x.map((y) => (y.id === a.id ? { ...y, ...body } : y)));
    try { await api(`/api/admin/admins/${a.id}`, "PATCH", body); toast("✓ اتحفظ"); }
    catch (e) { setAdmins(prev); toast((e as Error).message, true); }
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const d = await api<{ admin: Adm }>("/api/admin/admins", "POST", n);
      setAdmins([...admins, d.admin]);
      setN({ name: "", username: "", password: "", role: "staff" });
      toast("المشرف اتضاف");
    } catch (err) { toast((err as Error).message, true); }
  };
  const resetPass = async (a: Adm) => {
    const p = await askText(`كلمة سر جديدة لـ ${a.name}`, { message: "8 حروف على الأقل", type: "password", minLength: 8, ok: "تغيير", icon: "🔑" });
    if (!p) return;
    await patch(a, { password: p });
  };

  return (
    <div className="cols">
      <div className="stack" style={{ flex: "1 1 340px" }}>
        <div className="card stack">
          <h2>المشرفين</h2>
          {admins.map((a) => (
            <div key={a.id} className="row" style={{ border: "1px solid #26262c", borderRadius: 12, padding: 12, opacity: a.active ? 1 : 0.55 }}>
              <span className="adm-av">{a.name[0]}</span>
              <div style={{ flex: "1 1 120px", minWidth: 0 }}><b>{a.name}{a.id === meId ? " (إنت)" : ""}</b><div className="muted" dir="ltr" style={{ textAlign: "right" }}>{a.username}</div></div>
              <label><span className="sr">الدور</span>
                <select className="in" style={{ padding: "6px 8px", width: 130 }} value={a.role} disabled={a.id === meId} onChange={(e) => patch(a, { role: e.target.value })}>
                  <option value="owner">مالك</option><option value="staff">موظف طلبات</option>
                </select>
              </label>
              <Switch on={a.active} label="تفعيل الحساب" onChange={(v) => (a.id === meId ? toast("مينفعش توقف حسابك", true) : patch(a, { active: v }))} />
              <button className="btn sm" onClick={() => resetPass(a)}>كلمة السر</button>
            </div>
          ))}
          <p className="muted">موظف الطلبات بيشوف الطلبات والعملاء والإشعارات بس، ويغيّر حالة الطلب ويكتب ملاحظات. مش بيشوف الأسعار ولا الإعدادات.</p>
        </div>
        <form className="card stack" onSubmit={create}>
          <h2>مشرف جديد</h2>
          <label><span className="lbl">الاسم</span><input className="in" required value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} /></label>
          <label><span className="lbl">اسم المستخدم</span><input className="in" dir="ltr" required value={n.username} onChange={(e) => setN({ ...n, username: e.target.value.toLowerCase().replace(/\s/g, "") })} /></label>
          <label><span className="lbl">كلمة السر (8 على الأقل)</span><input className="in" dir="ltr" type="password" required minLength={8} value={n.password} onChange={(e) => setN({ ...n, password: e.target.value })} /></label>
          <label><span className="lbl">الدور</span><select className="in" value={n.role} onChange={(e) => setN({ ...n, role: e.target.value })}><option value="staff">موظف طلبات</option><option value="owner">مالك</option></select></label>
          <button className="btn gold">إضافة</button>
        </form>
      </div>

      <div className="card stack" style={{ flex: "2 1 420px" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>سجل التعديلات</h2>
          <div className="row">
            <label><span className="sr">المشرف</span><select className="in" style={{ width: 150 }} value={who} onChange={(e) => setWho(e.target.value)}><option value="">كل المشرفين</option>{people.map((p) => <option key={p}>{p}</option>)}</select></label>
            <label><span className="sr">بحث</span><input className="in" style={{ width: 180 }} placeholder="بحث في السجل..." value={q} onChange={(e) => setQ(e.target.value)} /></label>
          </div>
        </div>
        {shown.length === 0 ? <div className="empty">مفيش حاجة في السجل</div> : shown.map((l) => (
          <div key={l.id} className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start", borderBottom: "1px solid #1c1c22", paddingBottom: 10 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#FFC21A", marginTop: 8, flex: "none" }} />
            <div style={{ flex: 1 }}><div><b>{l.who}</b> {l.action}</div><div className="muted" style={{ fontSize: 12 }}>{fmtDate(l.at)}</div></div>
          </div>
        ))}
      </div>
    </div>
  );
}
