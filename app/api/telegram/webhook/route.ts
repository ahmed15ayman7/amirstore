import crypto from "node:crypto";
import { prisma } from "@/lib/db";
import { getSecrets, saveSecrets } from "@/lib/settings";
import { orderKeyboard, orderText, tg } from "@/lib/telegram";
import { setOrderStatus } from "@/lib/orders-admin";
import { logAction } from "@/lib/notify";

/* Telegram calls this. Only requests carrying our secret token are accepted, and only the linked chat can act on orders. */
type Update = {
  message?: { chat: { id: number }; from?: { first_name?: string }; text?: string };
  callback_query?: { id: string; from: { first_name?: string; username?: string }; data?: string; message?: { chat: { id: number }; message_id: number } };
};
const AR: Record<string, string> = { new: "جديد", paid: "اتدفع", done: "اتشحن", cancel: "ملغي" };

export async function POST(req: Request) {
  const sec = await getSecrets();
  const got = req.headers.get("x-telegram-bot-api-secret-token") || "";
  if (!sec.tgSecret || got.length !== sec.tgSecret.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(sec.tgSecret)))
    return new Response("forbidden", { status: 403 });
  const u = (await req.json().catch(() => ({}))) as Update;

  // linking: "/start <code>" from the chat that should receive orders
  if (u.message?.text) {
    const chat = String(u.message.chat.id), m = u.message.text.trim().match(/^\/start(?:\s+(\d{4}))?$|^(\d{4})$/);
    const code = m ? m[1] || m[2] : "";
    if (code && sec.tgLink && code === sec.tgLink) {
      await saveSecrets({ tgChat: chat, tgLink: "" });
      await tg("sendMessage", { chat_id: chat, text: "✅ تمام! الشات ده اتربط بلوحة تحكم Amir Store.\nكل طلب جديد هيوصلك هنا بأزرار تغيّر حالته." });
      await logAction("تيليجرام", "اتربط شات الإشعارات");
    } else if (chat !== sec.tgChat) {
      await tg("sendMessage", { chat_id: chat, text: "البوت ده خاص بأدمن Amir Store." });
    } else {
      await tg("sendMessage", { chat_id: chat, text: "أنا شغال ✅ الطلبات الجديدة هتوصلك هنا." });
    }
    return Response.json({ ok: true });
  }

  // a button on an order message
  const q = u.callback_query;
  if (q?.data) {
    const chat = String(q.message?.chat.id ?? "");
    if (!sec.tgChat || chat !== sec.tgChat) {
      await tg("answerCallbackQuery", { callback_query_id: q.id, text: "مش مسموح", show_alert: true });
      return Response.json({ ok: true });
    }
    const [kind, id, status] = q.data.split(":");
    if (kind === "st" && id && status in AR) {
      const who = "تيليجرام" + (q.from.first_name ? ` (${q.from.first_name})` : "");
      try {
        await setOrderStatus(id, status, who);
        await logAction(who, `غيّر حالة الطلب #${id} لـ ${AR[status]}`);
        const o = await prisma.order.findUnique({ where: { id }, include: { user: true, items: true } });
        if (o && q.message) {
          const t = {
            id: o.id, status: o.status, total: o.total, customer: o.user.name, phone: o.user.phone, pay: o.pay.replace("طريقة الدفع: ", ""), promo: o.promo, note: o.note, pointsUsed: o.pointsUsed,
            lines: o.items.map((i) => `${i.offer ? i.offer + " · " : ""}${i.coins ? i.coins.toLocaleString("en-US") + " " : ""}${i.platform}${i.qty > 1 ? " ×" + i.qty : ""}`),
          };
          await tg("editMessageText", { chat_id: chat, message_id: q.message.message_id, text: orderText(t), reply_markup: orderKeyboard(t, new URL(req.url).origin) });
        }
        await tg("answerCallbackQuery", { callback_query_id: q.id, text: `✓ ${AR[status]}${status === "paid" && o?.pointsEarned ? ` · +${o.pointsEarned} نقطة للعميل` : ""}` });
      } catch {
        await tg("answerCallbackQuery", { callback_query_id: q.id, text: "الطلب مش موجود", show_alert: true });
      }
    }
  }
  return Response.json({ ok: true });
}
