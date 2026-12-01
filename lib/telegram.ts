import "server-only";
import { getSecrets } from "@/lib/settings";

/* Telegram Bot API: messages to the linked admin chat, with buttons that act on orders */
export async function tg(method: string, body: object, token?: string) {
  const t = token ?? (await getSecrets()).tgToken;
  if (!t) return { ok: false, description: "no token" } as { ok: boolean; description?: string; result?: unknown };
  try {
    const r = await fetch(`https://api.telegram.org/bot${t}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000),
    });
    return (await r.json().catch(() => ({ ok: false }))) as { ok: boolean; description?: string; result?: unknown };
  } catch (e) {
    // network/timeout: never let a Telegram hiccup break an order or make Telegram retry the webhook
    return { ok: false, description: (e as Error).message };
  }
}

const STATUS_AR: Record<string, string> = { new: "🟡 جديد", paid: "🔵 اتدفع", done: "🟢 اتشحن", cancel: "🔴 ملغي" };

export type TgOrder = { id: string; status: string; total: number; customer: string; phone: string; lines: string[]; pay: string; promo?: string | null; note?: string | null; pointsUsed?: number };

export function orderText(o: TgOrder) {
  return [
    `🛒 طلب #${o.id}`,
    `👤 ${o.customer} · ${o.phone}`,
    ...o.lines.map((l) => `• ${l}`),
    `💰 الإجمالي: ${o.total.toLocaleString("en-US")}ج${o.promo ? ` (كود ${o.promo})` : ""}${o.pointsUsed ? ` · نقاط ${o.pointsUsed}` : ""}`,
    `💳 ${o.pay}`,
    ...(o.note ? [`📝 ${o.note}`] : []),
    `الحالة: ${STATUS_AR[o.status] ?? STATUS_AR.new}`,
  ].join("\n");
}

export function orderKeyboard(o: TgOrder, base: string) {
  const wa = `https://wa.me/${o.phone.replace(/^0/, "20")}`;
  const act = (s: string, label: string) => ({ text: label, callback_data: `st:${o.id}:${s}` });
  const rows: object[][] = [];
  if (o.status === "new") rows.push([act("paid", "✅ اتدفع"), act("cancel", "❌ إلغاء")]);
  else if (o.status === "paid") rows.push([act("done", "🚚 اتشحن"), act("cancel", "❌ إلغاء")]);
  else if (o.status === "cancel") rows.push([act("new", "↩️ رجّعه جديد")]);
  rows.push([{ text: "💬 واتساب العميل", url: wa }, ...(base.startsWith("https://") ? [{ text: "📋 الطلبات", url: `${base}/admin/orders` }] : [])]);
  return { inline_keyboard: rows };
}

/** new order → linked chat, with action buttons */
export async function sendOrder(o: TgOrder, base: string) {
  const { tgToken, tgChat } = await getSecrets();
  if (!tgToken || !tgChat) return false;
  const r = await tg("sendMessage", { chat_id: tgChat, text: orderText(o), reply_markup: orderKeyboard(o, base), disable_web_page_preview: true }, tgToken);
  return r.ok;
}
