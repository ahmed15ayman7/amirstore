"use client";
import { useEffect, useRef, useState } from "react";
import { Reveal, Snow, tilt } from "./fx";
import Hero3D from "./Hero3D";
import { goToPrices, useStore } from "./store";

/* every text below comes from the dashboard (data.site), defaults in lib/site.ts */
const useSite = () => useStore().data.site;
const waLink = (n: string, text?: string) => `https://wa.me/${n}${text ? "?text=" + encodeURIComponent(text) : ""}`;

function Brand() {
  return (
    <>
      <img src="/coins.png" alt="Amir Store" className="brand-ic" />
      <span className="brand-txt">
        <b className="gold-text">Amir Store</b>
        <small className="ef-chip">eFootball™ Coins</small>
      </span>
    </>
  );
}

/* ---------------- NAV ---------------- */
export function Nav() {
  const { user, cart, getItem, openCart, openAuth, badgePop } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const count = Object.keys(cart).reduce((a, id) => a + (getItem(id) ? cart[id] : 0), 0);

  useEffect(() => {
    const on = () => setScrolled(scrollY > 30);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    const b = badgeRef.current;
    if (!b || !badgePop) return;
    b.classList.remove("pop");
    void b.offsetWidth;
    b.classList.add("pop");
  }, [badgePop]);

  const links: [string, string][] = [
    ["services", "خدماتنا"], ["prices", "الأسعار"], ["tournament", "البطولة"],
    ["about", "ليه إحنا"], ["faq", "أسئلة"], ["contact", "تواصل"],
  ];
  return (
    <nav id="nav" className={scrolled ? "scrolled" : ""}>
      <div className="container nav-in">
        <a href="#home" className="brand"><Brand /></a>
        <div className={`nav-links${open ? " open" : ""}`} id="navLinks">
          {links.map(([id, t]) => (
            <a key={id} href={`#${id}`} onClick={() => setOpen(false)}>{t}</a>
          ))}
        </div>
        <div className="nav-actions">
          <button className={`acc-btn${user ? " in" : ""}`} id="accBtn" onClick={() => openAuth(user ? "acc" : "reg")}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
            <span id="accTxt">{user ? "أهلاً " + user.name.split(" ")[0] : "تسجيل"}</span>
          </button>
          <button className="icon-btn" id="cartBtn" aria-label="السلة" onClick={() => openCart(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6" /></svg>
            <span ref={badgeRef} className={`badge${count > 0 ? " on" : ""}`} id="badge">{count}</span>
          </button>
          <button className="icon-btn burger" id="burger" aria-label="القائمة" onClick={() => setOpen((o) => !o)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
          </button>
        </div>
      </div>
    </nav>
  );
}

/* ---------------- HERO ---------------- */
export function Hero() {
  const site = useSite();
  const vid = useRef<HTMLVideoElement>(null);
  const [noVideo, setNoVideo] = useState(false);
  useEffect(() => {
    const v = vid.current;
    if (!v) return;
    const hide = () => setNoVideo(true);
    const src = v.querySelector("source");
    src?.addEventListener("error", hide);
    v.addEventListener("error", hide);
    if (v.networkState === 3) hide(); // NETWORK_NO_SOURCE (error fired before hydration)
    return () => {
      src?.removeEventListener("error", hide);
      v.removeEventListener("error", hide);
    };
  }, []);
  return (
    <header className="hero" id="home">
      {/* فيديو الخلفية: حط ملف hero.mp4 في فولدر public وهيشتغل تلقائي */}
      <video className="hero-video" ref={vid} autoPlay muted loop playsInline preload="auto" style={noVideo ? { display: "none" } : undefined}>
        <source src={site.hero.video || "/hero.mp4"} type="video/mp4" />
      </video>
      <Hero3D />
      <div className="container">
        <div className="hero-content">
          <div className="pill"><i></i> {site.hero.pill}</div>
          <h1 className="display">
            <span className="line"><span>{site.hero.line1}</span></span>
            <span className="line"><span className="gold-text">{site.hero.line2}</span></span>
          </h1>
          <p className="lead">{site.hero.lead}</p>
          <div className="hero-cta">
            <a href="#prices" className="btn btn-gold">تصفح العروض 🟡</a>
            <a href={waLink(site.contact.wa)} target="_blank" rel="noopener" className="btn btn-ghost">كلمنا واتساب</a>
          </div>
        </div>
      </div>
      <div className="scroll-hint"></div>
    </header>
  );
}

/* ---------------- MARQUEE ---------------- */
export function Marquee() {
  const M = useSite().marquee;
  const all = [...M, ...M, ...M, ...M];
  return (
    <div className="marquee-wrap">
    <div className="marquee">
      <div className="marquee-track" id="marq">
        {all.map((t, i) => <span key={i}>{t}</span>)}
      </div>
    </div>
    </div>
  );
}

/* ---------------- FEATURES ---------------- */
export function Features() {
  const FEATS = useSite().features;
  return (
    <section>
      <div className="container">
        <div className="features">
          {FEATS.map(({ ic, h, p }) => (
            <Reveal key={h} className="feat"><div className="ic">{ic}</div><h3>{h}</h3><p>{p}</p></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- SERVICES ---------------- */
export function Services() {
  const { data, setTab } = useStore();
  return (
    <section id="services" style={{ paddingTop: 20 }}>
      <div className="container">
        <Reveal className="sec-head">
          <span className="kicker">Our Services</span>
          <h2 className="display">{data.services.length} خدمات <span className="gold-text">في مكان واحد</span></h2>
          <p>اختار الخدمة اللي تناسبك، ولو لعبتك مش موجودة كلمنا وهنشحنهالك.</p>
        </Reveal>
        <div className="services" id="services-grid">
          {data.services.map((s, i) => (
            <Reveal key={i} className="svc" {...tilt()} onClick={() => goToPrices(setTab, s.tab)}>
              <div className="glare"></div>
              <span className="num">0{i + 1}</span>
              <span className="emoji">{s.e}</span>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
              <span className="go">شوف الأسعار</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- HOW TO ORDER ---------------- */
export function HowTo() {
  const STEPS = useSite().steps;
  return (
    <section id="how" style={{ paddingTop: 40 }}>
      <div className="container">
        <Reveal className="sec-head">
          <span className="kicker">How It Works</span>
          <h2 className="display">طلبك في <span className="gold-text">{STEPS.length} خطوات</span></h2>
          <p>من غير لف ولا تعقيد، من اختيار العرض لحد ما الكوينز توصل حسابك.</p>
        </Reveal>
        <Reveal className="steps">
          <div className="steps-line"><i></i></div>
          {STEPS.map(({ ic, h, p }, i) => (
            <div className="step" key={h} style={{ "--d": i * 0.18 + "s" } as React.CSSProperties}>
              <div className="step-ic"><span>{ic}</span><em>{i + 1}</em></div>
              <h3>{h}</h3>
              <p>{p}</p>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}


/* ---------------- TOURNAMENT ---------------- */
export function Tournament() {
  const site = useSite(), t = site.tournament;
  if (!t.show) return null;
  return (
    <section id="tournament">
      <Snow />
      <div className="container tour">
        <Reveal className="tour-img"><img src={t.poster || "/winter-cup.jpg"} alt={t.title1 + " " + t.title2} loading="lazy" decoding="async" /></Reveal>
        <Reveal>
          <span className="kicker" style={{ color: "var(--ice)", fontWeight: 900, letterSpacing: 4, fontSize: 13 }}>{t.kicker}</span>
          <h2 className="display">{t.title1}<br /><span className="ice-text">{t.title2}</span></h2>
          <p style={{ color: "#c7d6e2" }}>{t.desc}</p>
          <div className="meta">
            <div><b>{t.players}</b><small>لاعب</small></div>
            <div><b>{t.rounds}</b><small>أدوار إقصاء</small></div>
            <div><b>🏆</b><small>بطل واحد</small></div>
          </div>
          <ul className="rules">
            {t.rules.map((r) => <li key={r}>{r}</li>)}
          </ul>
          <a href={waLink(site.contact.wa, "عايز أشترك في " + t.title1 + " " + t.title2)} target="_blank" rel="noopener" className="btn btn-gold">{t.cta}</a>
          <div className="bracket" id="bracket">
            {[16, 8, 4, 2, 1].map((n, ci) => (
              <div key={ci} className={`col${n === 1 ? " final" : ""}`}>
                {Array.from({ length: n }, (_, i) => <i key={i} style={{ animationDelay: `${ci * 0.35 + i * 0.03}s` }}></i>)}
              </div>
            ))}
          </div>
          <div className="bracket-cap">64 ← 32 ← 16 ← 8 ← 4 ← النهائي</div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------- PARTNERS ---------------- */
export function Partners() {
  const PARTNERS = useSite().partners;
  if (!PARTNERS.length) return null;
  return (
    <section>
      <div className="container">
        <Reveal className="sec-head">
          <span className="kicker">Trusted By Creators</span>
          <h2 className="display">اشتغلنا مع <span className="gold-text">صناع محتوى كتير</span></h2>
          <p>أدمن الشحن حالياً مع:</p>
        </Reveal>
        <div className="partners">
          {PARTNERS.map(({ a, n, s }) => (
            <Reveal key={n} className="partner"><div className="avatar">{a}</div><h4>{n}</h4><small>{s}</small></Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- ABOUT ---------------- */
export function About() {
  const site = useSite(), ab = site.about, CHECKS = site.checks;
  const gold = ab.title.indexOf("عيلة");
  return (
    <section id="about">
      <div className="container about">
        <Reveal className="about-card">
          <span className="kicker" style={{ color: "var(--gold)", fontWeight: 900, letterSpacing: 4, fontSize: 13 }}>WHY AMIR STORE</span>
          <h2 className="display">{gold >= 0 ? <>{ab.title.slice(0, gold)}<span className="gold-text">عيلة</span>{ab.title.slice(gold + 4)}</> : ab.title}</h2>
          <p>{ab.p1}</p>
          {site.contact.channel && <a className="btn btn-wa wa-channel" href={site.contact.channel} target="_blank" rel="noopener">📢 تابع قناتنا على واتساب</a>}
          <p>{ab.p2}</p>
          <div className="links-row">
            {ab.guaranteeUrl && <a className="btn btn-ghost" href={ab.guaranteeUrl} target="_blank" rel="noopener">📌 بوست الضمان</a>}
            {site.contact.telegram && <a className="btn btn-ghost" href={`https://t.me/${site.contact.telegram}`} target="_blank" rel="noopener">✈️ تيليجرام @{site.contact.telegram}</a>}
          </div>
        </Reveal>
        <div className="checks">
          {CHECKS.map(({ b, s, ltr }) => (
            <Reveal key={b} className="check">
              <div className="ok">✓</div>
              <div><b>{b}</b><br /><small style={{ color: "var(--muted)" }} dir={ltr ? "ltr" : undefined}>{s}</small></div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */
function QA({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const ans = useRef<HTMLDivElement>(null);
  return (
    <Reveal className={`qa${open ? " open" : ""}`}>
      <button onClick={() => setOpen((o) => !o)}>{q}</button>
      <div className="ans" ref={ans} style={{ maxHeight: open ? ans.current?.scrollHeight ?? 400 : 0 }}><p>{a}</p></div>
    </Reveal>
  );
}
export function Faq() {
  const { data } = useStore();
  return (
    <section id="faq" style={{ paddingTop: 40 }}>
      <div className="container">
        <Reveal className="sec-head">
          <span className="kicker">FAQ</span>
          <h2 className="display">أسئلة <span className="gold-text">بتتكرر</span></h2>
        </Reveal>
        <div className="faq" id="faqList">
          {data.faq.map(([q, a]) => <QA key={q} q={q} a={a} />)}
        </div>
      </div>
    </section>
  );
}

/* ---------------- CONTACT + FOOTER ---------------- */
export function Contact() {
  const c = useSite().contact;
  return (
    <section id="contact" style={{ paddingTop: 40 }}>
      <div className="container">
        <Reveal className="contact">
          <h2 className="display">جاهز <span className="gold-text">تشحن؟</span></h2>
          <p>ابعتلنا على الواتساب أو التيليجرام وهنرد عليك في أسرع وقت.</p>
          <div className="row">
            <a className="btn btn-wa" href={waLink(c.wa)} target="_blank" rel="noopener">واتساب</a>
            {c.telegram && <a className="btn btn-gold" href={`https://t.me/${c.telegram}`} target="_blank" rel="noopener">تيليجرام</a>}
          </div>
          <div className="num-list" dir="ltr">WhatsApp: +{c.wa}{c.telegram ? " · Telegram: @" + c.telegram : ""}</div>
        </Reveal>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="container foot">
        <div className="brand"><Brand /></div>
        <div className="warn">⚠️ الاستور للشحن فقط ومالناش علاقة بالحسابات</div>
        <div suppressHydrationWarning>© {new Date().getFullYear()} Amir Store. كل الحقوق محفوظة.</div>
        <div className="tm">eFootball™ علامة تجارية مملوكة لشركة KONAMI. Amir Store متجر شحن مستقل ومش تابع لـ KONAMI.</div>
      </div>
    </footer>
  );
}

export function WaFloat() {
  const wa = useSite().contact.wa;
  return (
    <a className="wa-float" href={waLink(wa)} target="_blank" rel="noopener" aria-label="واتساب">
      <svg width="30" height="30" viewBox="0 0 24 24" fill="#fff"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.6-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.2-1.4-.1-.1-.3-.2-.6-.3M12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4c-1-1.6-1.5-3.4-1.5-5.2C2.2 6.6 6.6 2.2 12 2.2c2.6 0 5.1 1 6.9 2.9 1.8 1.8 2.9 4.3 2.9 6.9 0 5.4-4.4 9.8-9.8 9.8M20.5 3.5C18.2 1.3 15.2 0 12 0 5.4 0 0 5.4 0 12c0 2.1.6 4.2 1.6 6L0 24l6.2-1.6c1.8 1 3.8 1.5 5.8 1.5 6.6 0 12-5.4 12-12 0-3.2-1.2-6.2-3.5-8.4" /></svg>
    </a>
  );
}
