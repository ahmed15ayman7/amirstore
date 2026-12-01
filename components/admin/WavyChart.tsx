"use client";
import { useEffect, useId, useRef, useState } from "react";

export type WavyPoint = { label: string; sub?: string; a: number; b?: number };

const fmt = (n: number) => n.toLocaleString("en-US");

/** smooth curve through points that never overshoots (monotone cubic, Fritsch–Carlson); points must be sorted by x */
function smooth(pts: [number, number][]) {
  const n = pts.length;
  if (n < 2) return n ? `M${pts[0][0]},${pts[0][1]}` : "";
  const dx = pts.slice(1).map((p, i) => p[0] - pts[i][0]);
  const m = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / dx[i]);
  const t = pts.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2));
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
    const a = t[i] / m[i], b = t[i + 1] / m[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); t[i] = k * a * m[i]; t[i + 1] = k * b * m[i]; }
  }
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = dx[i] / 3;
    d += ` C${x0 + h},${y0 + t[i] * h} ${x1 - h},${y1 - t[i + 1] * h} ${x1},${y1}`;
  }
  return d;
}

/**
 * Animated wavy area chart. Data is oldest → newest; drawn right → left to match the RTL page (newest on the left, like the sales bars).
 * `a` is the main series (gold area), `b` an optional second series (dashed line).
 */
export default function WavyChart({ data, aName, bName, height = 230 }: { data: WavyPoint[]; aName: string; bName?: string; height?: number }) {
  const id = useId().replace(/:/g, "");
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const padX = 26, top = 30, bottom = 30, H = height, innerH = H - top - bottom;
  const hasB = bName && data.some((d) => d.b != null);
  const max = Math.max(1, ...data.map((d) => Math.max(d.a, hasB ? d.b ?? 0 : 0)));
  const nice = (() => { const p = 10 ** Math.floor(Math.log10(max)); return Math.ceil(max / p) * p; })();
  const step = data.length > 1 ? (w - padX * 2) / (data.length - 1) : 0;
  const xOf = (i: number) => w - padX - i * step; // RTL: index 0 (oldest) on the right
  const yOf = (v: number) => top + innerH - (v / nice) * innerH;
  const ptsA = data.map((d, i) => [xOf(i), yOf(d.a)] as [number, number]).reverse();
  const ptsB = hasB ? data.map((d, i) => [xOf(i), yOf(d.b ?? 0)] as [number, number]).reverse() : [];
  const lineA = smooth(ptsA), lineB = hasB ? smooth(ptsB) : "";
  const base = top + innerH;
  const areaA = `${lineA} L${ptsA.at(-1)![0]},${base} L${ptsA[0][0]},${base} Z`;
  const grid = [0, 0.25, 0.5, 0.75, 1];
  const total = data.reduce((s, d) => s + d.a, 0);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * w;
    setHover(Math.max(0, Math.min(data.length - 1, Math.round((w - padX - x) / (step || 1)))));
  };
  const h = hover != null ? data[hover] : null;
  const tipLeft = hover != null ? Math.min(Math.max(xOf(hover), 70), w - 70) : 0;

  return (
    <div ref={box} className="wavy" style={{ position: "relative" }}>
      <div className="wavy-legend">
        <span><i style={{ background: "#FFC21A" }} />{aName} <b>{fmt(total)}</b></span>
        {hasB && <span><i className="dash" />{bName} <b>{fmt(data.reduce((s, d) => s + (d.b ?? 0), 0))}</b></span>}
      </div>
      <svg
        width="100%" height={H} viewBox={`0 0 ${w} ${H}`} role="img"
        aria-label={`${aName}: ` + data.map((d) => `${d.label} ${d.a}`).join("، ")}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)} style={{ display: "block", touchAction: "pan-y" }}
      >
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFC21A" stopOpacity="0.42" />
            <stop offset="70%" stopColor="#F5A623" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`s${id}`} x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="#F5A623" />
            <stop offset="100%" stopColor="#FFE07A" />
          </linearGradient>
          <filter id={`f${id}`} x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>

        {grid.map((g) => (
          <g key={g}>
            <line x1={padX} x2={w - padX} y1={yOf(nice * g)} y2={yOf(nice * g)} stroke="#26262c" strokeDasharray={g ? "3 5" : undefined} />
            {g > 0 && <text x={padX - 4} y={yOf(nice * g) - 5} fill="#71717a" fontSize="10.5" textAnchor="start">{fmt(Math.round(nice * g))}</text>}
          </g>
        ))}

        <path d={areaA} fill={`url(#g${id})`} className="wavy-area" />
        {hasB && <path d={lineB} fill="none" stroke="#a78bfa" strokeOpacity="0.85" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" className="wavy-b" />}
        <path d={lineA} fill="none" stroke="#FFC21A" strokeWidth="7" strokeOpacity="0.35" filter={`url(#f${id})`} pathLength={1} className="wavy-line" />
        <path d={lineA} fill="none" stroke={`url(#s${id})`} strokeWidth="3" strokeLinecap="round" pathLength={1} className="wavy-line" />

        {hover != null && <line x1={xOf(hover)} x2={xOf(hover)} y1={top - 8} y2={base} stroke="#FFC21A" strokeOpacity="0.35" strokeDasharray="3 4" />}
        {data.map((d, i) => (
          <g key={i} className="wavy-dot" style={{ animationDelay: `${0.9 + (data.length - 1 - i) * 0.08}s` }}>
            {hasB && <circle cx={xOf(i)} cy={yOf(d.b ?? 0)} r={hover === i ? 4 : 0} fill="#a78bfa" />}
            <circle cx={xOf(i)} cy={yOf(d.a)} r={hover === i ? 7 : 4.5} fill="#0d0d10" stroke="#FFC21A" strokeWidth={hover === i ? 3 : 2.2} style={{ transition: "r .15s" }} />
            <text x={xOf(i)} y={H - 8} textAnchor="middle" fill={hover === i ? "#FFC21A" : "#a1a1aa"} fontSize="11.5" fontWeight={hover === i ? 800 : 500}>{d.label}</text>
          </g>
        ))}
      </svg>
      {h && (
        <div className="wavy-tip" style={{ left: tipLeft, top: Math.max(0, yOf(h.a) - 8) }}>
          <div className="muted" style={{ fontSize: 11.5 }}>{h.label}{h.sub ? ` · ${h.sub}` : ""}</div>
          <div><i style={{ background: "#FFC21A" }} />{aName}: <b>{fmt(h.a)}</b></div>
          {hasB && <div><i style={{ background: "#a78bfa" }} />{bName}: <b>{fmt(h.b ?? 0)}</b></div>}
        </div>
      )}
    </div>
  );
}
