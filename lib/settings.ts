import "server-only";
import { prisma } from "@/lib/db";
import { DEFAULT_SITE, mergeSite, type Site } from "@/lib/site";

/* public site settings live in Setting("site") as JSON; secrets (Telegram, GA) in Setting("secrets") and never reach the browser */
export type Secrets = {
  tgToken?: string; tgChat?: string; tgBot?: string; tgSecret?: string; tgLink?: string; // Telegram bot, linked chat, webhook secret, one-time link code
  gaProperty?: string; gaClientEmail?: string; gaPrivateKey?: string;
};

async function readJson(key: string) {
  const row = await prisma.setting.findUnique({ where: { key } }).catch(() => null);
  if (!row) return null;
  try {
    return JSON.parse(row.value);
  } catch {
    return null;
  }
}

export async function getSite(): Promise<Site> {
  return mergeSite(await readJson("site"));
}

export async function saveSite(patch: Partial<Site>): Promise<Site> {
  const next = mergeSite({ ...(await getSite()), ...patch });
  await prisma.setting.upsert({ where: { key: "site" }, update: { value: JSON.stringify(next) }, create: { key: "site", value: JSON.stringify(next) } });
  return next;
}

export async function getSecrets(): Promise<Secrets> {
  const s = ((await readJson("secrets")) || {}) as Secrets;
  return {
    tgToken: s.tgToken || process.env.TELEGRAM_BOT_TOKEN || "",
    tgChat: s.tgChat || process.env.TELEGRAM_CHAT_ID || "",
    tgBot: s.tgBot || "", tgSecret: s.tgSecret || "", tgLink: s.tgLink || "",
    gaProperty: s.gaProperty || process.env.GA_PROPERTY_ID || "",
    gaClientEmail: s.gaClientEmail || process.env.GA_CLIENT_EMAIL || "",
    gaPrivateKey: s.gaPrivateKey || process.env.GA_PRIVATE_KEY || "",
  };
}

export async function saveSecrets(patch: Secrets) {
  const cur = ((await readJson("secrets")) || {}) as Secrets;
  const next = { ...cur, ...patch };
  await prisma.setting.upsert({ where: { key: "secrets" }, update: { value: JSON.stringify(next) }, create: { key: "secrets", value: JSON.stringify(next) } });
}

export { DEFAULT_SITE };
