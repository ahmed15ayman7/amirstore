/* Everything on the public site that the dashboard can edit.
 * Shared by client and server; the defaults are the texts the site shipped with,
 * so an empty database shows the original site. */

export type Feat = { ic: string; h: string; p: string };
export type BotEntry = { k: string; a: string; btn?: string; href?: string };
export type PointsRules = { per1000: number; value: number; min: number };

export type Site = {
  hero: { pill: string; line1: string; line2: string; lead: string; video: string };
  marquee: string[];
  features: Feat[];
  steps: Feat[];
  about: { title: string; p1: string; p2: string; guaranteeUrl: string };
  checks: { b: string; s: string; ltr?: boolean }[];
  tournament: { show: boolean; kicker: string; title1: string; title2: string; desc: string; players: string; rounds: string; rules: string[]; poster: string; cta: string };
  partners: { a: string; n: string; s: string }[];
  contact: { wa: string; telegram: string; channel: string };
  payments: { n: string; on: boolean }[];
  points: PointsRules;
  offerEndsAt: string | null;
  bot: BotEntry[];
};

export const DEFAULT_SITE: Site = {
  hero: {
    pill: "الموقع الوحيد والموثق لـ Amir Store",
    line1: "كوينز eFootball",
    line2: "وشحن لكل الألعاب",
    lead: "شحن كوينز eFootball (بيس) للأندرويد والآيفون: شرعي ومضمون، ومتاح أيضًا شحن بدون دخول على الحساب. وعروض الكوينز بتنزل هنا أول بأول.",
    video: "/hero.mp4",
  },
  marquee: ["شحن شرعي ومضمون", "6500 كوين أندرويد بـ 1950ج", "7190 كوين موقع اليابان بـ 2230ج", "بطولة Amir Store الشتوية - 64 لاعب", "شدات ببجي بالـ ID", "لحد 30,000 كوين في طلب واحد", "شحن بدخول أو من غير دخول", "ضمان بالإيصال", "🎁 20 نقطة Bonus مع كل 1000ج", "موجود شحن كل الألعاب"],
  features: [
    { ic: "🛡️", h: "شحن شرعي ومضمون", p: "كل الكوينز بتوصل بطريقة رسمية وآمنة على حسابك." },
    { ic: "🔒", h: "إنت اللي تختار", p: "اشحن بالدخول على حسابك بأقل سعر، أو من غير أي دخول بتكلفة أعلى شوية." },
    { ic: "⚡", h: "شحن سريع", p: "طلبك بيتنفذ في أسرع وقت بعد تأكيد التحويل، وضمان بالإيصال." },
    { ic: "🎮", h: "شحن كل الألعاب", p: "eFootball وببجي وألعاب تانية كتير في مكان واحد." },
  ],
  steps: [
    { ic: "🎯", h: "اختار عرضك", p: "من العروض أو الأسعار الأساسية، أو خلّي الحاسبة تختارلك أرخص تشكيلة." },
    { ic: "🛒", h: "ضيفه للسلة", p: "تقدر تجمع أكتر من باقة وتطبق كود الخصم لو معاك." },
    { ic: "👤", h: "سجّل مرة واحدة", p: "اسمك ورقم الواتساب بس، وكل طلباتك تتحفظ في حسابك." },
    { ic: "💬", h: "ابعت على واتساب", p: "الطلب بيوصل للأدمن جاهز برقمه، وتدفع فودافون كاش أو إنستاباي." },
    { ic: "⚡", h: "الكوينز توصلك", p: "شحن شرعي بالطريقة اللي اخترتها (بدخول أو من غير دخول)، وضمان بالإيصال." },
  ],
  about: {
    title: "إحنا هنا عيلة مش ستور",
    p1: "بنشحن لآلاف اللاعيبة بنفس الأمانة. عروض الكوينز بتنزل على قناتنا الرسمية على الواتساب أول بأول.",
    p2: "الاستور للشحن فقط، ومالناش علاقة ببيع أو شراء الحسابات.",
    guaranteeUrl: "https://www.facebook.com/share/p/1BFrnnuxXy/?mibextid=wwXIfr",
  },
  checks: [
    { b: "يوزر التيليجرام الوحيد", s: "t.me/amirovic7" },
    { b: "أرقام الواتساب الرسمية", s: "+20 103 080 2437 · wa.me/amirovic7", ltr: true },
    { b: "الدعم والمساعدة", s: "wa.me/+201030802437", ltr: true },
    { b: "شحن بدخول أو من غير دخول", s: "إنت اللي تختار، وحسابك أمانة معانا" },
  ],
  tournament: {
    show: true,
    kicker: "WINTER CUP 2027",
    title1: "انطلاق بطولة",
    title2: "Amir Store الشتوية",
    desc: "البطولة بنظام الكاس وأدوار إقصاء، وفيها 64 لاعب.",
    players: "64",
    rounds: "6",
    rules: ["تكون بتتعامل معانا، أو متفاعل في القناة أو الاستوري على الأقل.", "سنك يكون أكبر من 18 سنة.", "تحترم غيرك وتلتزم بمواعيد التنظيم، لأن البطولة فيها ناس كبيرة ومحترمة."],
    poster: "/winter-cup.jpg",
    cta: "❄ سجّل في البطولة",
  },
  partners: [
    { a: "S", n: "Salah Nafea", s: "Flamma" },
    { a: "K", n: "KHATAR PES", s: "Gaming" },
    { a: "3B", n: "3BHADY", s: "Gaming" },
    { a: "Dr", n: "Dr Efootball", s: "Creator" },
  ],
  contact: { wa: "201030802437", telegram: "amirovic7", channel: "https://whatsapp.com/channel/0029VarB54A2kNFgoS31ZI11" },
  payments: [{ n: "فودافون كاش", on: true }, { n: "إنستاباي", on: true }, { n: "اتصالات / أورانج كاش", on: true }],
  points: { per1000: 20, value: 1, min: 100 },
  offerEndsAt: null,
  bot: [],
};

/** stored JSON over the defaults, one level deep (a missing or broken key falls back) */
export function mergeSite(stored: unknown): Site {
  const s = (stored && typeof stored === "object" ? stored : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SITE } as Record<string, unknown>;
  for (const k of Object.keys(DEFAULT_SITE) as (keyof Site)[]) {
    const d = DEFAULT_SITE[k], v = s[k];
    if (v === undefined || v === null) continue;
    if (Array.isArray(d)) out[k] = Array.isArray(v) ? v : d;
    else if (d && typeof d === "object") out[k] = typeof v === "object" ? { ...d, ...(v as object) } : d;
    else out[k] = v;
  }
  return out as Site;
}
