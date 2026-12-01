"use client";
import { useEffect, useRef, useState } from "react";

/*
 * Centered in-page dialogs that replace the browser's confirm() / prompt() / alert().
 * Call ask() / askText() / tell() from anywhere; <DialogHost /> (mounted once in AdminShell) renders them.
 */
type Tone = "danger" | "gold";
type Req =
  | { kind: "confirm"; title: string; message?: string; ok?: string; cancel?: string; tone?: Tone; icon?: string; done: (v: boolean) => void }
  | { kind: "text"; title: string; message?: string; ok?: string; placeholder?: string; type?: string; minLength?: number; icon?: string; done: (v: string | null) => void }
  | { kind: "alert"; title: string; message?: string; ok?: string; icon?: string; done: () => void };

let push: ((r: Req) => void) | null = null;
const queue: Req[] = [];
const send = (r: Req) => (push ? push(r) : queue.push(r));

type ConfirmOpts = { message?: string; ok?: string; cancel?: string; tone?: Tone; icon?: string };
export const ask = (title: string, o: ConfirmOpts = {}) => new Promise<boolean>((done) => send({ kind: "confirm", title, ...o, done }));
export const askText = (title: string, o: { message?: string; ok?: string; placeholder?: string; type?: string; minLength?: number; icon?: string } = {}) =>
  new Promise<string | null>((done) => send({ kind: "text", title, ...o, done }));
export const tell = (title: string, o: { message?: string; ok?: string; icon?: string } = {}) => new Promise<void>((done) => send({ kind: "alert", title, ...o, done }));

export function DialogHost() {
  const [list, setList] = useState<Req[]>([]);
  const [val, setVal] = useState("");
  const [err, setErr] = useState("");
  const okRef = useRef<HTMLButtonElement>(null);
  const inRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    push = (r) => setList((l) => [...l, r]);
    if (queue.length) setList((l) => [...l, ...queue.splice(0)]);
    return () => { push = null; };
  }, []);
  const cur = list[0];

  const close = (result: unknown) => {
    if (!cur) return;
    (cur.done as (v: unknown) => void)(result);
    setList((l) => l.slice(1));
    setVal(""); setErr("");
  };
  const cancelValue = () => (cur?.kind === "confirm" ? false : cur?.kind === "text" ? null : undefined);
  const submit = () => {
    if (cur?.kind === "text") {
      const v = val.trim();
      if (!v) return setErr("اكتب قيمة الأول");
      if (cur.minLength && v.length < cur.minLength) return setErr(`لازم ${cur.minLength} حروف على الأقل`);
      return close(v);
    }
    close(cur?.kind === "confirm" ? true : undefined);
  };

  useEffect(() => {
    if (!cur) return;
    const t = setTimeout(() => (cur.kind === "text" ? inRef.current : okRef.current)?.focus(), 30);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); close(cancelValue()); } };
    addEventListener("keydown", key, true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { clearTimeout(t); removeEventListener("keydown", key, true); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  if (!cur) return null;
  const tone = cur.kind === "confirm" && cur.tone === "danger" ? "danger" : "gold";
  const icon = cur.icon ?? (cur.kind === "text" ? "✏️" : cur.kind === "alert" ? "ℹ️" : tone === "danger" ? "⚠️" : "❓");
  return (
    <div className="modal-bg dlg-bg" onClick={() => close(cancelValue())} role="presentation">
      <form
        className={`dlg dlg-${tone}`} role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby={cur.message ? "dlg-m" : undefined}
        onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); submit(); }}
      >
        <div className="dlg-ic" aria-hidden>{icon}</div>
        <h3 id="dlg-t">{cur.title}</h3>
        {cur.message && <p id="dlg-m" className="muted">{cur.message}</p>}
        {cur.kind === "text" && (
          <>
            <input ref={inRef} className="in" type={cur.type ?? "text"} dir="auto" placeholder={cur.placeholder} value={val} onChange={(e) => { setVal(e.target.value); setErr(""); }} aria-invalid={!!err} />
            {err && <span className="dlg-err">{err}</span>}
          </>
        )}
        <div className="dlg-actions">
          <button ref={okRef} type="submit" className={`btn ${tone === "danger" ? "red solid" : "gold"}`}>{cur.ok ?? (cur.kind === "alert" ? "تمام" : "تأكيد")}</button>
          {cur.kind !== "alert" && <button type="button" className="btn" onClick={() => close(cancelValue())}>{cur.kind === "confirm" ? cur.cancel ?? "إلغاء" : "إلغاء"}</button>}
        </div>
      </form>
    </div>
  );
}
