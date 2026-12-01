"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, api, fmtDate } from "./ui";

type N = { id: number; kind: string; text: string; link: string | null; read: boolean; createdAt: string };
const KIND: Record<string, [string, string, string]> = {
  order: ["طلبات", "M6 3h12l2 4v13H4V7zM4 7h16M9 11h6", "rgba(255,194,26,.15);color:#FFC21A"],
  customer: ["عملاء", "M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 10a3 3 0 100-6 3 3 0 000 6z", "rgba(59,130,246,.15);color:#93c5fd"],
  system: ["النظام", "M12 15a3 3 0 100-6 3 3 0 000 6z", "#1c1c22;color:#d4d4d8"],
  ga: ["الزيارات", "M4 13h6V4H4zM14 20h6v-9h-6z", "rgba(31,174,90,.15);color:#86efac"],
};

export default function NotificationsClient({ items: initial }: { items: N[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [f, setF] = useState("all");
  const list = items.filter((n) => f === "all" || (f === "unread" ? !n.read : n.kind === f));
  const mark = (n: N, read: boolean) => { setItems((a) => a.map((x) => (x.id === n.id ? { ...x, read } : x))); api("/api/admin/notifications", "PATCH", { id: n.id, read }).then(() => router.refresh()).catch(() => {}); };
  const all = async () => { setItems((a) => a.map((x) => ({ ...x, read: true }))); await api("/api/admin/notifications", "PATCH", { all: true }).catch(() => {}); router.refresh(); };
  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div className="row" role="group" aria-label="نوع الإشعار">
          {[["all", "الكل"], ["unread", "غير مقروء"], ...Object.entries(KIND).map(([k, v]) => [k, v[0]])].map(([k, l]) => (
            <button key={k} className={`chip${f === k ? " on" : ""}`} onClick={() => setF(k)}>{l}</button>
          ))}
        </div>
        <button className="btn" onClick={all}>تعليم الكل كمقروء</button>
      </div>
      <div className="card" style={{ padding: 0 }}>
        {list.length === 0 ? <div className="empty">مفيش إشعارات</div> : list.map((n) => {
          const k = KIND[n.kind] ?? KIND.system;
          return (
            <div key={n.id} className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start", padding: "12px 16px", borderBottom: "1px solid #1c1c22", background: n.read ? undefined : "rgba(255,194,26,.04)" }}>
              <span style={{ width: 38, height: 38, borderRadius: 12, display: "grid", placeItems: "center", flex: "none", background: k[2].split(";")[0], color: k[2].split("color:")[1] }}><Icon d={k[1]} size={18} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: n.read ? 500 : 800, whiteSpace: "pre-line" }}>{n.text}</div>
                <div className="muted" style={{ fontSize: 12 }}>{fmtDate(n.createdAt)} · {k[0]}</div>
              </div>
              <div className="row" style={{ gap: 6, flexWrap: "nowrap" }}>
                {n.link && <button className="btn sm" onClick={() => { if (!n.read) mark(n, true); router.push(n.link!); }}>فتح</button>}
                <button className="btn sm" onClick={() => mark(n, !n.read)}>{n.read ? "غير مقروء" : "مقروء"}</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
