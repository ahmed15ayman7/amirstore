import "server-only";
import { prisma } from "@/lib/db";
import { getSecrets } from "@/lib/settings";

/** a dashboard notification (bell + notifications page), mirrored to Telegram when a bot is set up */
export async function notify(kind: "order" | "customer" | "system" | "ga", text: string, link?: string, telegram = true) {
  await prisma.notification.create({ data: { kind, text, link: link ?? null } }).catch(() => {});
  if (telegram) await sendTelegram(text).catch(() => {});
}

export async function sendTelegram(text: string) {
  const { tgToken, tgChat } = await getSecrets();
  if (!tgToken || !tgChat) return false;
  const r = await fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: tgChat, text, disable_web_page_preview: true }),
    signal: AbortSignal.timeout(5000),
  });
  return r.ok;
}

/** who did what, for the activity log */
export async function logAction(who: string, action: string) {
  await prisma.activityLog.create({ data: { who, action } }).catch(() => {});
}
