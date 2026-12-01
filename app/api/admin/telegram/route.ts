import crypto from "node:crypto";
import { requireAdmin } from "@/lib/admin-auth";
import { getSecrets, saveSecrets } from "@/lib/settings";
import { tg } from "@/lib/telegram";
import { logAction } from "@/lib/notify";

/*
 * POST { action: "connect", token }  → checks the token, points the bot's webhook at this site, returns a one-time link code
 * POST { action: "status" }          → is a chat linked yet (the page polls this while waiting)
 * POST { action: "test" }            → test message to the linked chat
 * POST { action: "disconnect" }      → removes the webhook and forgets the bot
 */
export async function POST(req: Request) {
  const a = await requireAdmin("owner");
  if (a instanceof Response) return a;
  const b = await req.json().catch(() => ({}));
  const sec = await getSecrets();

  if (b.action === "connect") {
    const token = String(b.token || sec.tgToken || "").trim();
    if (!/^\d+:[\w-]{20,}$/.test(token)) return Response.json({ error: "التوكن شكله مش صحيح، انسخه من @BotFather زي ما هو" }, { status: 400 });
    const me = await tg("getMe", {}, token);
    if (!me.ok) return Response.json({ error: "التوكن ده مش شغال: " + (me.description || "") }, { status: 400 });
    const secret = crypto.randomBytes(24).toString("hex");
    const link = String(crypto.randomInt(1000, 9999));
    const origin = new URL(req.url).origin;
    let webhook = false, note = "";
    if (origin.startsWith("https://")) {
      const w = await tg("setWebhook", { url: `${origin}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message", "callback_query"], drop_pending_updates: true }, token);
      webhook = w.ok;
      if (!w.ok) note = w.description || "";
    } else note = "الأزرار في تيليجرام بتشتغل على الموقع الحقيقي (https) بس";
    const bot = (me.result as { username?: string })?.username || "";
    await saveSecrets({ tgToken: token, tgBot: bot, tgSecret: secret, tgLink: link, tgChat: "" });
    await logAction(a.name, `ربط بوت تيليجرام @${bot}`);
    return Response.json({ ok: true, bot, link, webhook, note });
  }

  if (b.action === "status") return Response.json({ ok: true, bot: sec.tgBot, linked: !!sec.tgChat });

  if (b.action === "test") {
    if (!sec.tgToken || !sec.tgChat) return Response.json({ error: "اربط البوت الأول" }, { status: 400 });
    const r = await tg("sendMessage", { chat_id: sec.tgChat, text: `✅ رسالة تجربة من لوحة تحكم Amir Store (${a.name})` });
    if (!r.ok) return Response.json({ error: "الرسالة موصلتش: " + (r.description || "") }, { status: 400 });
    return Response.json({ ok: true });
  }

  if (b.action === "disconnect") {
    if (sec.tgToken) await tg("deleteWebhook", {}).catch(() => {});
    await saveSecrets({ tgToken: "", tgChat: "", tgBot: "", tgSecret: "", tgLink: "" });
    await logAction(a.name, "فصل بوت تيليجرام");
    return Response.json({ ok: true });
  }
  return Response.json({ error: "?" }, { status: 400 });
}
