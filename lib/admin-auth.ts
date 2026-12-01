import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

/* Admin sessions: a separate signed cookie from the customers' one. */
const COOKIE = "amir_admin";
const SECRET = (process.env.AUTH_SECRET || "dev-secret") + ":admin";
// on Vercel (production or preview) admin access needs a real AUTH_SECRET, never the dev fallback
const SECRET_OK = !!process.env.AUTH_SECRET || !process.env.VERCEL;
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days
const sign = (v: string) => crypto.createHmac("sha256", SECRET).update(v).digest("base64url");

export type AdminRole = "owner" | "staff";
export type AdminUser = { id: string; name: string; username: string; role: AdminRole };

export async function setAdminSession(id: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${id}.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: MAX_AGE,
  });
}

export async function clearAdminSession() {
  (await cookies()).delete(COOKIE);
}

export async function getAdmin(): Promise<AdminUser | null> {
  if (!SECRET_OK) return null;
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig) return null;
  const expected = sign(`${id}.${exp}`);
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  if (+exp < Date.now() / 1000) return null;
  const a = await prisma.admin.findUnique({ where: { id } });
  if (!a || !a.active) return null;
  return { id: a.id, name: a.name, username: a.username, role: a.role === "owner" ? "owner" : "staff" };
}

/**
 * Log in. When there are no admins yet, the first owner is created from
 * ADMIN_USERNAME + ADMIN_PASSWORD (Vercel env) on the first successful login.
 */
export async function adminLogin(username: string, password: string): Promise<AdminUser | null> {
  const u = username.trim().toLowerCase();
  if (!u || !password || !SECRET_OK) return null;
  let a = await prisma.admin.findUnique({ where: { username: u } });
  if (!a && (await prisma.admin.count()) === 0) {
    const envU = (process.env.ADMIN_USERNAME || "").trim().toLowerCase(), envP = process.env.ADMIN_PASSWORD || "";
    if (!envU || !envP || u !== envU || password !== envP) return null;
    a = await prisma.admin.create({ data: { name: process.env.ADMIN_NAME || "Amir", username: u, password: await bcrypt.hash(password, 10), role: "owner" } });
  }
  if (!a || !a.active || !(await bcrypt.compare(password, a.password))) return null;
  await setAdminSession(a.id);
  return { id: a.id, name: a.name, username: a.username, role: a.role === "owner" ? "owner" : "staff" };
}

/** for API routes: the admin, or a Response to return */
export async function requireAdmin(role: AdminRole = "staff"): Promise<AdminUser | Response> {
  const a = await getAdmin();
  if (!a) return Response.json({ error: "سجّل دخول الأول" }, { status: 401 });
  if (role === "owner" && a.role !== "owner") return Response.json({ error: "الصلاحية دي للمالك بس" }, { status: 403 });
  return a;
}
