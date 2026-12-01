"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

/* ---------- API helper ---------- */
export async function api<T = Record<string, unknown>>(url: string, method: string, body?: unknown): Promise<T> {
  const r = await fetch(url, { method, headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error || "حصل خطأ، جرّب تاني");
  return d as T;
}

export const fmt = (n: number) => Number(n || 0).toLocaleString("en-US");
export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Africa/Cairo" });

/* ---------- auto-save ----------
 * save(key, run): every change calls this. With auto-save on, it runs 600ms after the last change to that key.
 * With auto-save off, it waits until the admin presses "حفظ". */
type SaveStatus = "saved" | "saving" | "dirty" | "error";
type SaveCtx = {
  save: (key: string, run: () => Promise<unknown>) => void;
  status: SaveStatus; auto: boolean; setAuto: (v: boolean) => void; pending: number; flush: () => void;
  toast: (t: string, err?: boolean) => void;
};
const Ctx = createContext<SaveCtx | null>(null);
export const useSaver = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("SaveProvider missing");
  return c;
};

export function SaveProvider({ children }: { children: React.ReactNode }) {
  const [auto, setAutoState] = useState(true);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [pending, setPending] = useState(0);
  const [toastMsg, setToast] = useState<{ t: string; err?: boolean } | null>(null);
  const queue = useRef(new Map<string, () => Promise<unknown>>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const inflight = useRef(0);
  const tt = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    try {
      if (localStorage.getItem("adm_auto") === "0") setAutoState(false);
    } catch {}
  }, []);

  const toast = useCallback((t: string, err?: boolean) => {
    setToast({ t, err });
    clearTimeout(tt.current);
    tt.current = setTimeout(() => setToast(null), err ? 4000 : 2200);
  }, []);

  const runOne = useCallback(async (key: string) => {
    const run = queue.current.get(key);
    if (!run) return;
    queue.current.delete(key);
    setPending(queue.current.size);
    inflight.current++;
    setStatus("saving");
    try {
      await run();
      inflight.current--;
      if (!inflight.current) setStatus(queue.current.size ? "dirty" : "saved");
    } catch (e) {
      inflight.current--;
      setStatus("error");
      toast((e as Error).message, true);
    }
  }, [toast]);

  const flush = useCallback(() => {
    for (const k of [...queue.current.keys()]) {
      clearTimeout(timers.current.get(k));
      runOne(k);
    }
  }, [runOne]);

  const save = useCallback((key: string, run: () => Promise<unknown>) => {
    queue.current.set(key, run);
    setPending(queue.current.size);
    clearTimeout(timers.current.get(key));
    if (auto) {
      setStatus("saving");
      timers.current.set(key, setTimeout(() => runOne(key), 600));
    } else setStatus("dirty");
  }, [auto, runOne]);

  const setAuto = (v: boolean) => {
    setAutoState(v);
    try {
      localStorage.setItem("adm_auto", v ? "1" : "0");
    } catch {}
    if (v) flush();
  };

  // don't lose unsaved edits on close
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (queue.current.size) e.preventDefault();
    };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, []);

  return (
    <Ctx.Provider value={{ save, status, auto, setAuto, pending, flush, toast }}>
      {children}
      {toastMsg && <div className={`toast${toastMsg.err ? " err" : ""}`} role="status">{toastMsg.t}</div>}
    </Ctx.Provider>
  );
}

export function SaveIndicator() {
  const { status, auto, setAuto, pending, flush } = useSaver();
  const TXT: Record<SaveStatus, [string, string]> = {
    saved: ["✓ اتحفظ", "#86efac"], saving: ["بيتحفظ...", "#a1a1aa"], dirty: ["تغييرات مش محفوظة", "#FFC21A"], error: ["الحفظ فشل", "#fca5a5"],
  };
  return (
    <div className="adm-save">
      <span style={{ color: TXT[status][1] }}>{TXT[status][0]}</span>
      {!auto && pending > 0 && <button className="btn sm gold" onClick={flush}>حفظ ({pending})</button>}
      <span className="muted hide-sm" style={{ fontSize: 12 }}>حفظ تلقائي</span>
      <Switch on={auto} onChange={setAuto} label="الحفظ التلقائي" />
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={`sw${on ? " on" : ""}`} onClick={() => onChange(!on)}>
      <i></i>
    </button>
  );
}

/** a text/number input that keeps local state and auto-saves */
export function SaveInput({
  value, onSave, saveKey, className = "cell", type = "text", ...rest
}: { value: string | number; onSave: (v: string) => Promise<unknown>; saveKey: string; className?: string; type?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const { save } = useSaver();
  const [v, setV] = useState(String(value ?? ""));
  useEffect(() => setV(String(value ?? "")), [value]);
  return (
    <input
      {...rest}
      type={type}
      className={className}
      value={v}
      onChange={(e) => {
        const nv = e.target.value;
        setV(nv);
        save(saveKey, () => onSave(nv));
      }}
    />
  );
}

export function SaveTextarea({ value, onSave, saveKey, ...rest }: { value: string; onSave: (v: string) => Promise<unknown>; saveKey: string } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange">) {
  const { save } = useSaver();
  const [v, setV] = useState(value ?? "");
  useEffect(() => setV(value ?? ""), [value]);
  return <textarea {...rest} className="in" value={v} onChange={(e) => { setV(e.target.value); save(saveKey, () => onSave(e.target.value)); }} />;
}

export const STATUS: Record<string, string> = { new: "جديد", paid: "اتدفع", done: "اتشحن", cancel: "ملغي" };
export const normStatus = (s: string) => (s in STATUS ? s : "new");

export const Icon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
