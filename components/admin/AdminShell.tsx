"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon, SaveIndicator, SaveProvider, api, fmtDate } from "./ui";
import { DialogHost } from "./dialog";

export type ShellAdmin = { name: string; role: "owner" | "staff" };

const I = {
  overview: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 7h6V4h-6z",
  orders: "M6 3h12l2 4v13H4V7zM4 7h16M9 11h6",
  products: "M20 12l-8 8-9-9V3h8zM7.5 7.5h.01",
  customers: "M16 19v-1a4 4 0 00-4-4H6a4 4 0 00-4 4v1M9 10a3 3 0 100-6 3 3 0 000 6zM22 19v-1a4 4 0 00-3-3.9M16 4.1a3 3 0 010 5.8",
  coupons: "M3 8V6h18v2a2 2 0 000 4v2H3v-2a2 2 0 000-4zM9 6v12",
  content: "M4 5h16M4 10h16M4 15h10M4 20h7",
  extras: "M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0z",
  notifs: "M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8M10 21h4",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  admins: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-3.5-3.5",
  menu: "M4 6h16M4 12h16M4 18h16",
};

// [path, label, icon, owner-only, page subtitle]
const NAV: [string, string, string, boolean, string][] = [
  ["/admin", "نظرة عامة", I.overview, false, "ملخص المبيعات والزيارات"],
  ["/admin/orders", "الطلبات", I.orders, false, "غيّر الحالة أو اكتب ملاحظة من الجدول مباشرة"],
  ["/admin/products", "الأسعار والمنتجات", I.products, true, "اكتب السعر مكانه وبيتحفظ ويظهر على الموقع فورًا"],
  ["/admin/customers", "العملاء", I.customers, false, "ابحث وفلتر، ودوس على أي عميل تفتح ملفه"],
  ["/admin/coupons", "كوبونات الخصم", I.coupons, true, "النسبة والمدة وعدد الاستخدام لكل كوبون"],
  ["/admin/content", "محتوى الموقع", I.content, true, "نصوص الصفحة الرئيسية والشريط والأسئلة"],
  ["/admin/extras", "البطولة والشركاء والبوت", I.extras, true, "أقسام إضافية في الموقع"],
  ["/admin/notifications", "الإشعارات", I.notifs, false, "كل اللي حصل في المتجر"],
  ["/admin/settings", "الإعدادات", I.settings, true, "التواصل والنقاط والدفع والتكاملات"],
  ["/admin/admins", "المشرفين والسجل", I.admins, true, "مين يقدر يدخل، ومين غيّر إيه"],
];

type Notif = { id: number; kind: string; text: string; link: string | null; read: boolean; createdAt: string };
type Hit = { main: string; sub: string; href: string };

export default function AdminShell({ admin, newOrders, unread: unread0, children }: { admin: ShellAdmin; newOrders: number; unread: number; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<Notif[] | null>(null);
  const [unread, setUnread] = useState(unread0);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<{ title: string; items: Hit[] }[] | null>(null);
  const st = useRef<ReturnType<typeof setTimeout>>(undefined);

  const nav = NAV.filter((n) => admin.role === "owner" || !n[3]);
  const cur = [...NAV].sort((a, b) => b[0].length - a[0].length).find((n) => path === n[0] || path.startsWith(n[0] + "/")) ?? NAV[0];
  const isProfile = /^\/admin\/customers\/.+/.test(path);

  useEffect(() => { setMenu(false); setNotifOpen(false); setQ(""); setHits(null); }, [path]);
  useEffect(() => setUnread(unread0), [unread0]);
  // keep the bell fresh
  useEffect(() => {
    const t = setInterval(() => api<{ unread: number }>("/api/admin/notifications?count=1", "GET").then((d) => setUnread(d.unread)).catch(() => {}), 60000);
    return () => clearInterval(t);
  }, []);

  const openNotifs = async () => {
    const open = !notifOpen;
    setNotifOpen(open);
    if (open) {
      const d = await api<{ items: Notif[]; unread: number }>("/api/admin/notifications?limit=5", "GET").catch(() => null);
      if (d) { setNotifs(d.items); setUnread(d.unread); }
    }
  };
  const readAll = async () => {
    await api("/api/admin/notifications", "PATCH", { all: true }).catch(() => {});
    setUnread(0);
    setNotifs((n) => n?.map((x) => ({ ...x, read: true })) ?? null);
    router.refresh();
  };
  const goNotif = async (n: Notif) => {
    if (!n.read) api("/api/admin/notifications", "PATCH", { id: n.id }).catch(() => {});
    router.push(n.link || "/admin/notifications");
  };

  const onSearch = (v: string) => {
    setQ(v);
    clearTimeout(st.current);
    if (!v.trim()) return setHits(null);
    st.current = setTimeout(async () => {
      const d = await api<{ groups: { title: string; items: Hit[] }[] }>("/api/admin/search?q=" + encodeURIComponent(v.trim()), "GET").catch(() => null);
      setHits(d?.groups ?? []);
    }, 250);
  };

  const logout = async () => {
    await api("/api/admin/auth", "DELETE").catch(() => {});
    router.replace("/admin/login");
  };

  return (
    <SaveProvider>
      <div className="adm">
        <button className={`adm-scrim${menu ? " open" : ""}`} onClick={() => setMenu(false)} aria-label="قفل القائمة" />
        <aside className={`adm-side${menu ? " open" : ""}`} aria-label="القائمة">
          <div className="adm-brand">
            <div className="adm-logo">A</div>
            <div><b>Amir Store</b><span className="muted" style={{ fontSize: 12 }}>لوحة التحكم</span></div>
          </div>
          <nav className="adm-nav" aria-label="أقسام لوحة التحكم">
            {nav.map(([href, label, icon]) => {
              const on = cur[0] === href;
              const badge = href === "/admin/orders" ? newOrders : href === "/admin/notifications" ? unread : 0;
              return (
                <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
                  <Icon d={icon} />
                  <span>{label}</span>
                  {badge > 0 && <span className="pill" style={{ background: "#FFC21A", color: "#140f00", flex: "none" }}>{badge}</span>}
                </Link>
              );
            })}
          </nav>
          <div className="adm-me">
            <div className="adm-av">{admin.name[0]}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <b style={{ display: "block" }}>{admin.name}</b>
              <span className="muted" style={{ fontSize: 12 }}>{admin.role === "owner" ? "مالك · كل الصلاحيات" : "موظف طلبات"}</span>
            </div>
            <button className="btn sm" onClick={logout}>خروج</button>
          </div>
          <a className="btn sm" href="/" target="_blank" rel="noopener">فتح الموقع ↗</a>
        </aside>

        <main className="adm-main">
          <header className="adm-top">
            <button className="btn adm-burger" onClick={() => setMenu(true)} aria-label="فتح القائمة"><Icon d={I.menu} /></button>
            <div className="adm-title">
              <h1>{isProfile ? "ملف العميل" : cur[1]}</h1>
              <p className="muted">{isProfile ? "بيانات العميل وطلباته ونقاطه" : cur[4]}</p>
            </div>
            <SaveIndicator />

            <div className="adm-pop-wrap">
              <button className="btn" onClick={openNotifs} aria-label="الإشعارات" aria-expanded={notifOpen}>
                <Icon d={I.notifs} size={18} />
                {unread > 0 && <span className="pill" style={{ background: "#ef4444", color: "#fff", padding: "1px 7px" }}>{unread}</span>}
              </button>
              {notifOpen && (
                <div className="adm-pop" style={{ left: 0, width: "min(360px, 88vw)" }}>
                  <div className="row" style={{ justifyContent: "space-between", padding: "10px 14px", borderBottom: "1px solid #26262c" }}>
                    <b>الإشعارات</b>
                    <button className="btn sm" onClick={readAll}>تعليم الكل كمقروء</button>
                  </div>
                  {notifs === null ? <div className="empty">لحظة...</div> : notifs.length === 0 ? <div className="empty">مفيش إشعارات</div> :
                    notifs.map((n) => (
                      <button key={n.id} className="adm-row" onClick={() => goNotif(n)}>
                        <span style={{ flex: 1 }}>
                          <span style={{ display: "block", fontWeight: n.read ? 500 : 800, whiteSpace: "pre-line" }}>{n.text.split("\n")[0]}</span>
                          <span className="muted" style={{ fontSize: 12 }}>{fmtDate(n.createdAt)}</span>
                        </span>
                        {!n.read && <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#FFC21A", marginTop: 6, flex: "none" }} />}
                      </button>
                    ))}
                  <Link className="adm-row" href="/admin/notifications" style={{ justifyContent: "center", color: "#FFC21A", fontWeight: 800, borderTop: "1px solid #26262c" }}>عرض كل الإشعارات</Link>
                </div>
              )}
            </div>

            <div className="adm-search">
              <label style={{ display: "block", position: "relative" }}>
                <span className="sr">بحث في اللوحة</span>
                <input className="in" placeholder="ابحث: عميل، موبايل، رقم طلب، باقة..." value={q} onChange={(e) => onSearch(e.target.value)} style={{ paddingRight: 38 }} />
                <span style={{ position: "absolute", right: 12, top: 11, color: "#a1a1aa" }}><Icon d={I.search} size={18} /></span>
              </label>
              {q.trim() && hits && (
                <div className="adm-pop" style={{ right: 0, left: 0, maxHeight: 400, overflowY: "auto" }}>
                  {hits.length === 0 ? <div className="empty">مفيش نتايج لـ «{q}»</div> : hits.map((g) => (
                    <div key={g.title}>
                      <div className="adm-grp">{g.title}</div>
                      {g.items.map((h, i) => (
                        <Link key={i} className="adm-row" href={h.href}>
                          <span style={{ flex: 1 }}><span style={{ display: "block", fontWeight: 700 }}>{h.main}</span><span className="muted" style={{ fontSize: 12 }}>{h.sub}</span></span>
                        </Link>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </header>
          {children}
        </main>
      </div>
      <DialogHost />
    </SaveProvider>
  );
}
