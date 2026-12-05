"use client";
import { useEffect, useMemo, useState } from "react";
import { fmt, useStore } from "./store";
import { dealText, inScope, isPromoKind, isScoped, itemTitle, promoDiscount } from "@/lib/pricing";
import { pointsEarned, pointsToUse } from "@/lib/points";

const newOrderId = () => "AS-" + Date.now().toString(36).slice(-5).toUpperCase();

type Line = { id: string; pk: string; coins: number; qty: number; price: number; platform: string; offer: string; kind: string; title: string; label: string };

function useCartLines() {
  const { cart, getItem, promo, user, usePoints, data } = useStore();
  const rules = data.site.points;
  return useMemo(() => {
    const lines: Line[] = Object.keys(cart)
      .filter((id) => cart[id] > 0 && getItem(id))
      .map((id) => {
        const it = getItem(id)!;
        const title = itemTitle(it, it.cu);
        const offer = it.kind === "offer" ? (it.s ? "عرض - " + it.s : "عرض") : it.kind === "bundle" ? (it.c ? "باقة لاعب" : "اشتراك") : "سعر أساسي";
        return { id, pk: it.pk, coins: it.c, qty: cart[id], price: it.p, platform: it.label.replace(/^[^ ]+ /, ""), offer, kind: it.kind, title, label: it.label };
      });
    const subtotal = lines.reduce((a, i) => a + i.price * i.qty, 0);
    const discount = promoDiscount(lines, promo?.percent ?? 0, promo?.scope, promo?.amount ?? 0);
    const count = lines.reduce((a, i) => a + i.qty, 0);
    const payable = subtotal - discount;
    const used = user && usePoints ? pointsToUse(user.points, payable, rules) : 0;
    const total = payable - used * rules.value;
    return { lines, subtotal, discount, used, total, earned: pointsEarned(total, rules), count, rules };
  }, [cart, getItem, promo, user, usePoints, rules]);
}

function PromoBox() {
  const { promo, setPromo, data, toast, user } = useStore();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  // a code applied as a guest is checked again once the customer logs in (one use per customer)
  useEffect(() => {
    if (!promo || !user) return;
    fetch("/api/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promo.code }) })
      .then((r) => r.json())
      .then((d) => {
        if (!d?.ok) {
          setPromo(null);
          setErr(d?.error || "الكود مش صحيح");
        }
      })
      .catch(() => {});
  }, [user?.phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const { lines, discount } = useCartLines();
  if (!data.promoPercent && !data.promoAmount && !promo) return null;
  if (promo) {
    const scoped = isScoped(promo.scope);
    const none = scoped && lines.length > 0 && discount === 0;
    return (
      <>
        <div className="promo on">
          🎟️ <b dir="ltr">{promo.code}</b> متطبق · خصم {dealText(promo)}{scoped ? " على منتجات مختارة" : ""}
          <a onClick={() => setPromo(null)}>إلغاء</a>
        </div>
        {none && <div className="promo-err">الكود ده على منتجات معينة، ومفيش منها في سلتك دلوقتي</div>}
      </>
    );
  }
  const apply = async () => {
    if (!code.trim()) return;
    setBusy(true);
    setErr("");
    const r = await fetch("/api/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return setErr(d.error || "الكود مش صحيح");
    setPromo({ code: d.code, percent: d.percent ?? 0, amount: d.amount ?? 0, scope: d.scope });
    setCode("");
    toast(`كود الخصم اتطبق 🎉 ${dealText({ percent: d.percent ?? 0, amount: d.amount ?? 0 })}`);
  };
  return (
    <>
      <div className={`promo${err ? " bad" : ""}`}>
        <input placeholder="كود الخصم" value={code} dir="ltr" onChange={(e) => { setCode(e.target.value); setErr(""); }}
          onKeyDown={(e) => e.key === "Enter" && apply()} />
        <button onClick={apply} disabled={busy}>{busy ? "..." : "تطبيق"}</button>
      </div>
      {err && <div className="promo-err">{err}</div>}
    </>
  );
}

function PointsBox({ earned }: { earned: number }) {
  const { user, usePoints, setUsePoints, data } = useStore();
  const { value: POINT_VALUE, min: MIN_REDEEM } = data.site.points;
  const bal = user?.points ?? 0;
  return (
    <div className="pts">
      {user && bal > 0 && (
        bal >= MIN_REDEEM ? (
          <label className="pts-use">
            <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} />
            <span></span> استخدم نقاطك: <b>{fmt(bal)}</b> نقطة (= {fmt(bal * POINT_VALUE)}ج)
          </label>
        ) : (
          <div className="pts-line">🎁 معاك <b>{fmt(bal)}</b> نقطة · تقدر تستخدمها من {MIN_REDEEM} نقطة</div>
        )
      )}
      {earned > 0 && <div className="pts-line earn">🎁 {user ? "هتكسب" : "سجّل واكسب"} <b>{fmt(earned)}</b> نقطة مع الطلب ده (بعد تأكيد الدفع)</div>}
    </div>
  );
}

export default function CartDrawer() {
  const { cart, setQty, clearCart, cartOpen, openCart, user, setUser, openAuth, pendingCheckout, toast, promo, setPromo, setUsePoints } = useStore();
  const { lines, subtotal, discount, used, total, earned, rules } = useCartLines();
  const { data } = useStore();
  const PAY = data.site.payments.map((p) => "طريقة الدفع: " + p.n);
  const POINT_VALUE = rules.value;
  const [note, setNote] = useState("");
  const [pay, setPay] = useState(PAY[0] ?? "");
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (lines.length && user && !orderId) setOrderId(newOrderId());
  }, [lines.length, user, orderId]);

  let label = "إرسال الطلب على واتساب",
    href = "#",
    disabled = false;
  if (!lines.length) {
    label = "السلة فاضية";
    disabled = true;
  } else if (!user) {
    label = "سجّل وكمّل الطلب";
  } else if (orderId) {
    const msg =
      `طلب جديد من موقع Amir Store 🟡\nرقم الطلب: #${orderId}\n\nالعميل: ${user.name}\nالموبايل: ${user.phone}\n\n` +
      lines.map((i) => `• ${i.title} (${i.platform} - ${i.offer}) × ${i.qty} = ${fmt(i.price * i.qty)}ج`).join("\n") +
      (discount || used ? `\n\nالمجموع: ${fmt(subtotal)}ج` : "") +
      (discount ? `\nكود الخصم ${promo!.code} (-${dealText(promo!)}): -${fmt(discount)}ج` : "") +
      (used ? `\nخصم النقاط (${fmt(used)} نقطة): -${fmt(used * POINT_VALUE)}ج` : "") +
      `\n\nالإجمالي: ${fmt(total)} جنيه${earned ? `\nنقاط هيكسبها بعد التأكيد: +${fmt(earned)}` : ""}\n${pay}${note.trim() ? "\nملاحظات: " + note.trim() : ""}`;
    href = `https://wa.me/${data.site.contact.wa}?text=${encodeURIComponent(msg)}`;
  }

  const onCheckout = (e: React.MouseEvent) => {
    if (!lines.length) {
      e.preventDefault();
      toast("السلة فاضية");
      return;
    }
    if (!user) {
      e.preventDefault();
      pendingCheckout.current = true;
      openCart(false);
      openAuth("reg", "سجّل بياناتك علشان نأكد طلبك 🟡");
      return;
    }
    // save the order (prices + discount are recalculated on the server)
    fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({ id: orderId, cart, pay, note: note.trim(), promo: promo?.code, usePoints: used > 0 }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && typeof d.points === "number" && user) {
          setUser({ ...user, points: d.points });
          if (d.earned) toast(`🎁 كسبت ${fmt(d.earned)} نقطة · رصيدك ${fmt(d.points)} نقطة`);
        }
      })
      .catch(() => {});
    const sent = orderId;
    setTimeout(() => {
      clearCart();
      setUsePoints(false);
      setPromo(null);
      setOrderId(null);
      setNote("");
      openCart(false);
      toast(`طلبك #${sent} اتبعت ✅`);
    }, 400);
  };

  return (
    <>
      <div className={`overlay${cartOpen ? " on" : ""}`} id="overlay" onClick={() => openCart(false)}></div>
      <aside className={`drawer${cartOpen ? " on" : ""}`} id="drawer">
        <header>
          <h3>سلة <span className="gold-text">الطلبات</span></h3>
          <button className="icon-btn" id="closeCart" aria-label="إغلاق" onClick={() => openCart(false)}>✕</button>
        </header>
        <div className="items" id="items">
          {lines.length ? (
            lines.map((l) => (
              <div className="item" key={l.id}>
                <div className="mini"></div>
                <div className="info">
                  <b>{l.title}</b>
                  <small>
                    {l.label} · {l.offer}
                    {promo && isPromoKind(l.kind) && inScope(promo.scope, l.id, l.pk) && <span className="ok-promo"> · {promo.amount ? "عليه الخصم" : `-${promo.percent}%`}</span>}
                  </small>
                  <br />
                  <span style={{ color: "var(--gold)", fontWeight: 900 }}>{fmt(l.price * l.qty)} ج</span>
                </div>
                <div className="qty">
                  <button onClick={() => setQty(l.id, 1)}>+</button>
                  <b>{l.qty}</b>
                  <button onClick={() => setQty(l.id, -1)}>−</button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty">
              <div className="coin3d"><div className="e"></div><div className="f">A</div><div className="f b">A</div></div>
              السلة فاضية<br />اختار عرض من الأسعار وابدأ 🟡
            </div>
          )}
        </div>
        <footer>
          <div id="custLine">
            {user ? (
              <div className="cust-line">
                👤 <b>{user.name}</b> · <span dir="ltr">{user.phone}</span>
                <a onClick={() => { openCart(false); openAuth("acc"); }}>تغيير</a>
              </div>
            ) : (
              <div className="cust-line">
                🔒 هتسجّل بياناتك قبل إرسال الطلب
                <a onClick={() => { openCart(false); openAuth("reg"); }}>تسجيل</a>
              </div>
            )}
          </div>
          <PromoBox />
          <PointsBox earned={earned} />
          <input id="cNote" placeholder="ملاحظات (اختياري): السيرفر، نوع الجهاز..." value={note} onChange={(e) => setNote(e.target.value)} />
          <select id="cPay" value={pay} onChange={(e) => setPay(e.target.value)}>
            {PAY.map((p) => <option key={p}>{p}</option>)}
          </select>
          {(discount > 0 || used > 0) && (
            <div className="subrows">
              <div><span>المجموع</span><span>{fmt(subtotal)} ج</span></div>
              {discount > 0 && <div className="disc"><span>خصم الكود</span><span>-{fmt(discount)} ج</span></div>}
              {used > 0 && <div className="disc"><span>خصم النقاط</span><span>-{fmt(used * POINT_VALUE)} ج</span></div>}
            </div>
          )}
          <div className="total"><span>الإجمالي</span><span id="total">{fmt(total)} ج</span></div>
          <a className={`btn btn-wa${disabled ? " disabled" : ""}`} id="checkout" href={href} target="_blank" rel="noopener" onClick={onCheckout}>{label}</a>
        </footer>
      </aside>
    </>
  );
}

/* sticky bar on phones while the cart has items */
export function MobileCartBar() {
  const { cartOpen, openCart } = useStore();
  const { count, total } = useCartLines();
  return (
    <button className={`mcart${count > 0 && !cartOpen ? " on" : ""}`} onClick={() => openCart(true)} aria-hidden={!count}>
      <span className="mc-n">{count}</span>
      <span>كمّل طلبك</span>
      <b>{fmt(total)} ج</b>
    </button>
  );
}

export function Toast() {
  const { toastState } = useStore();
  return (
    <div className={`toast${toastState.on ? " on" : ""}`} id="toast">🟡 <span id="toastTxt">{toastState.text}</span></div>
  );
}
