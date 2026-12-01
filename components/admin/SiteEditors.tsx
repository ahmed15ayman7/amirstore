"use client";
import { useRef, useState } from "react";
import type { Site } from "@/lib/site";
import { useSaver } from "./ui";

/** holds the site settings; every change auto-saves its whole section */
export function useSiteState(initial: Site) {
  const { save } = useSaver();
  const [site, setSite] = useState(initial);
  const set = <K extends keyof Site>(k: K, v: Site[K]) => {
    setSite((s) => ({ ...s, [k]: v }));
    save(`site-${String(k)}`, async () => {
      const r = await fetch("/api/admin/site", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ site: { [k]: v } }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "الحفظ فشل");
    });
  };
  return { site, set };
}

export function Field({ label, value, onChange, area, ltr, placeholder, rows = 3, type = "text" }: {
  label: string; value: string; onChange: (v: string) => void; area?: boolean; ltr?: boolean; placeholder?: string; rows?: number; type?: string;
}) {
  return (
    <label style={{ display: "block" }}>
      <span className="lbl">{label}</span>
      {area
        ? <textarea className="in" rows={rows} dir={ltr ? "ltr" : undefined} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input className="in" type={type} dir={ltr ? "ltr" : undefined} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

/** an editable list of objects: add, remove, move up/down, each field edited in place */
export function ListEditor<T extends Record<string, unknown>>({ items, onChange, fields, blank, addLabel = "+ إضافة", title }: {
  items: T[]; onChange: (v: T[]) => void; blank: T; addLabel?: string; title?: (it: T, i: number) => string;
  fields: { k: keyof T & string; label: string; area?: boolean; ltr?: boolean; width?: string; placeholder?: string }[];
}) {
  const upd = (i: number, k: string, v: string) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const a = items.slice();
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <div className="stack">
      {items.map((it, i) => (
        <div key={i} style={{ border: "1px solid #26262c", borderRadius: 12, padding: 12 }} className="stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <b className="muted" style={{ fontSize: 12.5 }}>{title ? title(it, i) : `#${i + 1}`}</b>
            <div className="row" style={{ gap: 4 }}>
              <button type="button" className="btn sm" disabled={i === 0} onClick={() => move(i, -1)} aria-label="لفوق">↑</button>
              <button type="button" className="btn sm" disabled={i === items.length - 1} onClick={() => move(i, 1)} aria-label="لتحت">↓</button>
              <button type="button" className="btn sm red" onClick={() => onChange(items.filter((_, j) => j !== i))}>حذف</button>
            </div>
          </div>
          <div className="row" style={{ alignItems: "flex-start" }}>
            {fields.map((f) => (
              <div key={f.k} style={{ flex: f.width ?? "1 1 200px", minWidth: 0 }}>
                <Field label={f.label} area={f.area} ltr={f.ltr} placeholder={f.placeholder} value={String(it[f.k] ?? "")} onChange={(v) => upd(i, f.k, v)} />
              </div>
            ))}
          </div>
        </div>
      ))}
      <button type="button" className="btn" style={{ alignSelf: "flex-start" }} onClick={() => onChange([...items, { ...blank }])}>{addLabel}</button>
    </div>
  );
}

/** a list of plain strings, one per line */
export function LinesField({ label, items, onChange, rows = 5 }: { label: string; items: string[]; onChange: (v: string[]) => void; rows?: number }) {
  const [txt, setTxt] = useState(items.join("\n"));
  return (
    <label style={{ display: "block" }}>
      <span className="lbl">{label}</span>
      <textarea className="in" rows={rows} value={txt} onChange={(e) => { setTxt(e.target.value); onChange(e.target.value.split("\n").map((s) => s.trim()).filter(Boolean)); }} />
    </label>
  );
}

/** upload an image/video to the database and hand back its url */
export function Upload({ label, value, onChange, accept = "image/*" }: { label: string; value: string; onChange: (url: string) => void; accept?: string }) {
  const { toast } = useSaver();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("file", f);
    const r = await fetch("/api/admin/upload", { method: "POST", body: fd }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r?.ok) return toast(d.error || "الرفع فشل", true);
    onChange(d.url);
    toast("الملف اترفع ✓");
  };
  const isVideo = /\.mp4$|video/.test(value) || accept.startsWith("video");
  return (
    <div className="stack" style={{ gap: 6 }}>
      <span className="lbl" style={{ marginBottom: 0 }}>{label}</span>
      <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}>
        <input ref={ref} type="file" accept={accept} className="sr" onChange={(e) => pick(e.target.files?.[0])} />
        {busy ? "بيترفع..." : value ? (isVideo ? <span>✓ {value}</span> : <img src={value} alt="" style={{ maxHeight: 120, maxWidth: "100%", borderRadius: 10 }} />) : "اسحب الملف هنا أو دوس تختار"}
      </label>
      {value && <button type="button" className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => onChange("")}>شيل الملف</button>}
    </div>
  );
}
