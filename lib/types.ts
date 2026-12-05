import type { Site } from "./site";
export type Product = { id: string; c: number; p: number; s?: string; hot: boolean; tag?: string; name?: string; unit?: string; ask: boolean; kind: "offer" | "base" | "bundle" };
export type CalcCfg = { min: number; max: number; step: number; quick: number[] };
/** unit = what is sold ("كوين" / "شدة"), unitPl = plural for headings, face = letter on the 3D coin */
export type PlatformMeta = { unit: string; unitPl: string; face: string; game: string; banner?: string; bundleLabel?: string; calc: CalcCfg };
export type Platform = { key: string; label: string; notes: string[]; items: Product[] } & PlatformMeta;
export type Service = { e: string; t: string; d: string; tab: string };
export type StoreData = { platforms: Platform[]; services: Service[]; faq: [string, string][]; promoPercent: number; promoAmount: number; promoEndsAt: string | null; promoScoped: boolean; offerEndsAt: string | null; site: Site };
export type User = { name: string; phone: string; email: string | null; platform: string | null; points: number };
export type OrderLine = { id: string; coins: number; qty: number; price: number; platform: string; offer: string };
export type Order = { id: string; date: string; items: OrderLine[]; total: number; status: string; pointsEarned?: number; pointsUsed?: number };
