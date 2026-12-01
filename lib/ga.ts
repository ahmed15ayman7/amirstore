import "server-only";
import crypto from "node:crypto";
import { getSecrets } from "@/lib/settings";

/* Google Analytics Data API with a service account (no extra packages): visitors today/yesterday + top sources (7 days) */
export type GADay = { date: string; users: number; views: number };
export type GAStats = { today: number; yesterday: number; views: number; sources: { name: string; n: number }[]; week: GADay[] } | { error: string } | null;

/** last 7 calendar days in Cairo time as YYYYMMDD (GA's date format), oldest first */
const last7 = () => Array.from({ length: 7 }, (_, i) => new Date(Date.now() + 2 * 3600e3 - (6 - i) * 864e5).toISOString().slice(0, 10).replace(/-/g, ""));

let cache: { at: number; v: GAStats } | null = null;

async function token(email: string, key: string) {
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({ iss: email, scope: "https://www.googleapis.com/auth/analytics.readonly", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 })}`;
  const sig = crypto.createSign("RSA-SHA256").update(unsigned).sign(key.replace(/\\n/g, "\n"), "base64url");
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
    signal: AbortSignal.timeout(6000),
  });
  const d = await r.json();
  if (!r.ok) throw new Error(d.error_description || "GA auth failed");
  return d.access_token as string;
}

export async function gaStats(force = false): Promise<GAStats> {
  if (!force && cache && Date.now() - cache.at < 5 * 60 * 1000) return cache.v;
  const { gaProperty, gaClientEmail, gaPrivateKey } = await getSecrets();
  if (!gaProperty || !gaClientEmail || !gaPrivateKey) return null;
  try {
    const at = await token(gaClientEmail, gaPrivateKey);
    const run = (body: object) =>
      fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${gaProperty}:runReport`, {
        method: "POST", headers: { Authorization: `Bearer ${at}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(6000),
      }).then((r) => r.json());
    const [days, src] = await Promise.all([
      run({ dateRanges: [{ startDate: "6daysAgo", endDate: "today" }], dimensions: [{ name: "date" }], metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }] }),
      run({ dateRanges: [{ startDate: "7daysAgo", endDate: "today" }], dimensions: [{ name: "sessionSource" }], metrics: [{ name: "sessions" }], limit: 5, orderBys: [{ metric: { metricName: "sessions" }, desc: true }] }),
    ]);
    if (days.error) throw new Error(days.error.message);
    const rows = (days.rows ?? []) as { dimensionValues: { value: string }[]; metricValues: { value: string }[] }[];
    const byDate = new Map(rows.map((r) => [r.dimensionValues[0].value, r.metricValues]));
    const week = last7().map((date) => ({ date, users: Number(byDate.get(date)?.[0].value ?? 0), views: Number(byDate.get(date)?.[1].value ?? 0) }));
    const t = week[6], y = week[5];
    const v: GAStats = {
      today: t.users, views: t.views, yesterday: y.users, week,
      sources: ((src.rows ?? []) as typeof rows).map((r) => ({ name: r.dimensionValues[0].value === "(direct)" ? "مباشر" : r.dimensionValues[0].value, n: Number(r.metricValues[0].value) })),
    };
    cache = { at: Date.now(), v };
    return v;
  } catch (e) {
    return { error: (e as Error).message };
  }
}
