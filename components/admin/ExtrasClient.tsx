"use client";
import type { Site } from "@/lib/site";
import { Field, LinesField, ListEditor, Upload, useSiteState } from "./SiteEditors";
import { Switch } from "./ui";

export default function ExtrasClient({ site: initial }: { site: Site }) {
  const { site, set } = useSiteState(initial);
  const t = site.tournament, T = (p: Partial<Site["tournament"]>) => set("tournament", { ...t, ...p });
  return (
    <div className="cols">
      <div className="card stack" style={{ flex: "1 1 340px" }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>البطولة</h2>
          <label className="row" style={{ gap: 8 }}><span className="muted">ظاهرة في الموقع</span><Switch on={t.show} label="إظهار قسم البطولة" onChange={(v) => T({ show: v })} /></label>
        </div>
        <Field label="الكلمة الصغيرة اللي فوق" ltr value={t.kicker} onChange={(v) => T({ kicker: v })} />
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 160px" }}><Field label="العنوان - السطر الأول" value={t.title1} onChange={(v) => T({ title1: v })} /></div>
          <div style={{ flex: "1 1 160px" }}><Field label="العنوان - السطر التلجي" value={t.title2} onChange={(v) => T({ title2: v })} /></div>
        </div>
        <Field label="الوصف" area rows={2} value={t.desc} onChange={(v) => T({ desc: v })} />
        <div className="row" style={{ alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 100px" }}><Field label="عدد اللاعيبة" ltr value={t.players} onChange={(v) => T({ players: v })} /></div>
          <div style={{ flex: "1 1 100px" }}><Field label="أدوار الإقصاء" ltr value={t.rounds} onChange={(v) => T({ rounds: v })} /></div>
          <div style={{ flex: "1 1 160px" }}><Field label="زرار التسجيل" value={t.cta} onChange={(v) => T({ cta: v })} /></div>
        </div>
        <LinesField label="الشروط (شرط في كل سطر)" items={t.rules} onChange={(v) => T({ rules: v })} />
        <Upload label="بوستر البطولة" value={t.poster === "/winter-cup.jpg" ? "" : t.poster} onChange={(u) => T({ poster: u || "/winter-cup.jpg" })} />
      </div>

      <div className="card stack" style={{ flex: "1 1 340px" }}>
        <h2>صناع المحتوى والشركاء</h2>
        <ListEditor items={site.partners} onChange={(v) => set("partners", v)} blank={{ a: "", n: "", s: "" }} addLabel="+ إضافة شريك" title={(it) => it.n || "شريك جديد"}
          fields={[{ k: "a", label: "الحروف في الدايرة", width: "0 0 110px", ltr: true }, { k: "n", label: "الاسم", ltr: true }, { k: "s", label: "الوصف", ltr: true }]} />
      </div>

      <div className="card stack" style={{ flex: "1 1 100%" }}>
        <h2>ردود الشات بوت</h2>
        <p className="muted">الردود دي بتتضاف فوق ردود البوت الأساسية (الأسعار بتتولد من الأسعار لوحدها). الكلمات بفصلة، والزرار اختياري: لو مفيش لينك بيفتح الواتساب.</p>
        <ListEditor items={site.bot.map((b) => ({ k: b.k, a: b.a, btn: b.btn ?? "", href: b.href ?? "" }))} onChange={(v) => set("bot", v)} blank={{ k: "", a: "", btn: "", href: "" }} addLabel="+ رد جديد" title={(it) => it.k || "رد جديد"}
          fields={[{ k: "k", label: "الكلمات اللي بيتعرف بيها", placeholder: "مثلاً: عرض الجمعة، الجمعة" }, { k: "a", label: "الرد", area: true, width: "1 1 100%" }, { k: "btn", label: "نص الزرار" }, { k: "href", label: "لينك الزرار", ltr: true, placeholder: "https://..." }]} />
      </div>
    </div>
  );
}
