import "dotenv/config";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { directUrl } from "../lib/db-url";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: directUrl() }) });

/* ⚠️ بعد أي تعديل في الأسعار هنا زوّد CATALOG_VERSION علشان التعديل يتطبق على قاعدة البيانات في الـ deploy الجاي */
const CATALOG_VERSION = "2026-11-30.1";

type Kind = "offer" | "base" | "bundle";
type It = { c?: number; p?: number; s?: string; hot?: 1; tag?: string; name?: string; unit?: string; ask?: 1; kind?: Kind };
const SITE_NOTES = ["آيفون وأندرويد", "سيرفر اللعبة لازم يكون نفس سيرفر موقع My Konami", "السن لازم يكون فوق 21 سنة", "متاح الشحن بدخول أو من غير دخول على الحساب"];
const base = (rows: [number, number][]): It[] => rows.map(([c, p]) => ({ c, p, kind: "base" }));
const offer = (it: It): It => ({ ...it, kind: "offer" });

const PLATFORMS: Record<string, { label: string; notes: string[]; items: It[]; meta?: Record<string, unknown> }> = {
  android: { label: "🤖 أندرويد", notes: ["شحن شرعي ومضمون", "الأسعار دي بالدخول على الحساب، ومن غير دخول متاح بتكلفة أعلى شوية", "ضمان بالإيصال"], items: [
    // العروض الحالية (خصم)
    offer({ c: 500, p: 180 }), offer({ c: 1500, p: 480 }), offer({ c: 4500, p: 1350 }),
    offer({ c: 2000, p: 640, s: "أول عرضين مع بعض", hot: 1 }), offer({ c: 6500, p: 1950, s: "التلت عروض مع بعض", hot: 1, tag: "الأوفر" }),
    // الأسعار الأساسية
    ...base([[500, 270], [800, 420], [1000, 480], [1500, 720], [2000, 920], [3000, 1350], [4000, 1800], [5000, 2050],
      [6000, 2500], [7000, 2950], [10000, 3600], [15000, 5300], [25000, 8800], [30000, 10300]]),
    // باقات اللاعبين
    { name: "سواريز", c: 50, p: 80, s: "لاعب + 50 كوين", kind: "bundle", unit: "⚽" },
    { name: "إيكر كاسياس", c: 100, p: 160, s: "لاعب + 100 كوين", kind: "bundle", unit: "🧤" },
    { name: "الحضري", c: 10, p: 55, s: "لاعب + 10 كوين", kind: "bundle", unit: "🦅" },
    { name: "التلاتة مع بعض", c: 160, p: 270, s: "سواريز + كاسياس + الحضري", kind: "bundle", unit: "⭐", hot: 1, tag: "الأوفر" },
  ] },
  ios: { label: "🍎 آيفون", notes: ["شحن شرعي ومضمون", "الأسعار دي بالدخول على الحساب، ومن غير دخول متاح بتكلفة أعلى شوية", "ضمان بالإيصال"], items: [
    offer({ c: 500, p: 180 }), offer({ c: 1500, p: 480 }), offer({ c: 4500, p: 1350 }),
    offer({ c: 2000, p: 640, s: "أول عرضين مع بعض", hot: 1 }), offer({ c: 6500, p: 1950, s: "التلت عروض مع بعض", hot: 1, tag: "الأوفر" }),
    ...base([[500, 270], [1000, 470], [2000, 900], [3000, 1350], [4000, 1800], [5000, 2050], [7000, 2900],
      [10000, 3600], [15000, 5200], [25000, 8700], [30000, 10200]]),
  ] },
  jp: { label: "🇯🇵 موقع - اليابان", notes: SITE_NOTES, items: [
    offer({ c: 190, p: 85 }), offer({ c: 7000, p: 2150 }), offer({ c: 7190, p: 2230, s: "العرضين مع بعض", hot: 1, tag: "الأوفر" })] },
  world: { label: "🌍 موقع - مصر وباقي الدول", notes: SITE_NOTES, items: [
    offer({ c: 190, p: 85 }), offer({ c: 7000, p: 2350 }), offer({ c: 7190, p: 2430, s: "العرضين مع بعض", hot: 1, tag: "الأوفر" })] },
  steam: { label: "💙 ستيم", notes: ["لمنصة Steam", "متاح الشحن بدخول أو من غير دخول على الحساب"], items: [
    offer({ c: 190, p: 85 }), offer({ c: 500, p: 175 }), offer({ c: 1500, p: 520 }), offer({ c: 4500, p: 1450, hot: 1, tag: "الأكثر طلباً" })] },
  pubg: {
    label: "🔫 ببجي موبايل",
    notes: ["الأسعار الأساسية شحن بالـ ID 🆔 من غير أي بيانات دخول", "التخفيضات شحن عن طريق الأكونت", "متوفر عروض الازدهار وأي حزمة داخل اللعبة"],
    meta: {
      unit: "شدة", unitPl: "الشدات", face: "UC", game: "PUBG Mobile", bundleLabel: "🌟 برايم والحزم",
      calc: { min: 300, max: 16200, step: 60, quick: [660, 1800, 3850, 8100, 16200] },
    },
    items: [
      // تخفيضات شحن ببجي أكونت
      offer({ c: 325, p: 260 }), offer({ c: 660, p: 480 }), offer({ c: 1800, p: 1300, hot: 1 }),
      offer({ c: 3850, p: 2200, hot: 1 }), offer({ c: 8100, p: 4300, hot: 1, tag: "الأوفر" }),
      // الأسعار الأساسية (شحن بالـ ID)
      ...base([[120, 130], [325, 300], [660, 550], [1015, 880], [1800, 1380], [2010, 1630], [3850, 2600], [4000, 2750], [8100, 5200]]),
      // برايم
      { name: "برايم", c: 0, p: 75, s: "اشتراك برايم العادي", kind: "bundle", unit: "🛍️" },
      { name: "برايم بلس", c: 0, p: 550, s: "اشتراك برايم بلس", kind: "bundle", unit: "🌟" },
      // متاح شحنها والسعر حسب العرض الحالي
      { name: "عروض الازدهار", s: "كل عروض الازدهار متاحة", kind: "bundle", unit: "🎁", ask: 1 },
      { name: "أي حزمة داخل اللعبة", s: "ابعتلنا اسم الحزمة أو سكرين", kind: "bundle", unit: "📦", ask: 1 },
    ],
  },
  other: { label: "🎮 ألعاب تانية", notes: ["الأسعار بتتغير، اسألنا على السعر الحالي"], items: [
    { name: "جواهر فري فاير", unit: "💎", ask: 1 }, { name: "أي لعبة تانية", unit: "🎮", ask: 1 }] },
};
const SERVICES = [
  { e: "🤖", t: "كوينز eFootball أندرويد", d: "عروض الكوينز لأجهزة الأندرويد بأقل سعر.", tab: "android" },
  { e: "🍎", t: "كوينز eFootball آيفون", d: "عروض الآيفون بأسعار خاصة.", tab: "ios" },
  { e: "🇯🇵", t: "عروض موقع My Konami - اليابان", d: "عرض 7000 و190 كوين لسيرفر اليابان.", tab: "jp" },
  { e: "🌍", t: "عروض موقع My Konami - مصر وباقي الدول", d: "عروض الموقع لسيرفر مصر وباقي الدول.", tab: "world" },
  { e: "💙", t: "كوينز ستيم", d: "شحن كوينز eFootball على منصة Steam.", tab: "steam" },
  { e: "🔫", t: "شدات ببجي موبايل", d: "شحن UC بالـ ID من 120 لحد 8100 شدة، تخفيضات على الأكونت، برايم، عروض الازدهار وأي حزمة.", tab: "pubg" },
  { e: "🎮", t: "شحن باقي الألعاب", d: "أي لعبة تانية؟ كلمنا وهنشحنهالك.", tab: "other" },
];
const FAQ = [
  ["إيه الفرق بين العروض والأسعار الأساسية؟", "العروض هي خصومات بتنزل لفترة على باقات معينة وبتكون أرخص بكتير. الأسعار الأساسية متاحة طول الوقت وبكميات لحد 30,000 كوين، ولو معاك كود خصم بيتطبق عليها."],
  ["شحن شدات ببجي بيتم إزاي؟", "الأسعار الأساسية بتتشحن بالـ ID بتاعك بس من غير أي بيانات دخول. التخفيضات (325 لحد 8100 شدة) أرخص بكتير وبتتشحن عن طريق الأكونت. وكمان متاح اشتراك برايم وبرايم بلس، وعروض الازدهار وأي حزمة داخل اللعبة (اسأل على سعرها)."],
  ["هل الشحن محتاج أدخل على حسابي؟", "إنت اللي تختار: فيه شحن بالدخول على حسابك وده الأرخص، وفيه شحن من غير أي دخول بتكلفة أعلى شوية. قول للأدمن الطريقة اللي تريحك وهو يقولك السعر. وفي ببجي الأسعار الأساسية بالـ ID بس، والتخفيضات بالأكونت."],
  ["إيه الفرق بين عروض اللعبة وعروض الموقع؟", "عروض موقع My Konami بتديك كوينز مجانية أكتر من اللي جوه اللعبة. لازم سيرفر اللعبة يكون نفس سيرفر الموقع، وسنك يكون فوق 21 سنة."],
  ["إزاي أكسب نقاط Bonus؟", "مع كل 1,000ج في طلبك بتكسب 20 نقطة، والنقاط بتتضاف لحسابك أول ما تبعت الطلب. كل نقطة = 1ج، ولما رصيدك يوصل 100 نقطة تقدر تستخدمه كخصم من السلة. رصيدك هتلاقيه في «حسابي»."],
  ["بتبيعوا أو بتشتروا حسابات؟", "لأ، الاستور للشحن فقط ومالناش أي علاقة بالحسابات."],
];

/* one-time moves for the dashboard; safe to run on every deploy */
async function migrate() {
  // the coupon that used to live in code
  if ((await prisma.coupon.count()) === 0)
    await prisma.coupon.create({ data: { code: "AMIRSTORE", percent: 6, endsAt: new Date("2026-12-05T23:59:59+02:00"), oncePerUser: true, active: true } });
}

async function main() {
  await migrate();
  // `--sync` (used in the Vercel build): the dashboard owns the catalog now, so a deploy only fills an EMPTY database.
  // `npm run db:seed` without --sync still resets the catalog to this file.
  if (process.argv.includes("--sync") && (await prisma.platform.count()) > 0) {
    console.log("Catalog managed from the dashboard — skipping seed");
    return;
  }
  await prisma.product.deleteMany();
  await prisma.platform.deleteMany();
  await prisma.service.deleteMany();
  await prisma.faq.deleteMany();
  let ps = 0;
  for (const [key, v] of Object.entries(PLATFORMS)) {
    await prisma.platform.create({
      data: {
        key, label: v.label, notes: JSON.stringify(v.notes), meta: JSON.stringify(v.meta ?? {}), sort: ps++,
        products: { create: v.items.map((it, i) => ({
          id: `${key}-${it.kind ?? "base"}-${it.c ?? i}-${i}`, coins: it.c ?? null, price: it.p ?? null, sub: it.s ?? null,
          hot: !!it.hot, tag: it.tag ?? null, name: it.name ?? null, unit: it.unit ?? null, ask: !!it.ask,
          kind: it.kind ?? "base", sort: i,
        })) },
      },
    });
  }
  await prisma.service.createMany({ data: SERVICES.map((s, i) => ({ emoji: s.e, title: s.t, desc: s.d, tab: s.tab, sort: i })) });
  await prisma.faq.createMany({ data: FAQ.map(([q, a], i) => ({ question: q, answer: a, sort: i })) });
  await prisma.setting.upsert({
    where: { key: "catalogVersion" },
    update: { value: CATALOG_VERSION },
    create: { key: "catalogVersion", value: CATALOG_VERSION },
  });
  console.log(`Seeded ✔ (catalog ${CATALOG_VERSION})`);
}
main().finally(() => prisma.$disconnect());
