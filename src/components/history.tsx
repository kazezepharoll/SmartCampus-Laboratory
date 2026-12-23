"use client";

import { useEffect, useRef, useState } from "react";
import { deviceInfo, fmtReading, type DeviceType } from "@/lib/devices";
import type { History } from "@/lib/queries";
import { fmtDateTime, fmtTime } from "@/lib/site";

const W = 560, H = 190, L = 48, R = 14, T = 14, B = 26;
const SHOWN: DeviceType[] = ["temperature", "co2", "humidity", "power"];

function ticksFor(lo: number, hi: number) {
  const raw = (hi - lo) / 3;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-6; v += step) out.push(v);
  return out;
}

function Chart({ type, points, hours, max }: { type: DeviceType; points: { at: number; value: number }[]; hours: number; max: number | null }) {
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const info = deviceInfo[type];
  if (points.length < 2) return <p className="p-4 text-soft">Not enough {info.label} readings in this period yet.</p>;

  const values = points.map((p) => p.value);
  let lo = Math.min(...values), hi = Math.max(...values);
  // Show the limit only when readings come near it, so ordinary variation stays readable.
  const showLimit = max !== null && max <= hi + Math.max(hi - lo, Math.abs(hi) * 0.08);
  if (showLimit) hi = Math.max(hi, max!);
  const pad = Math.max((hi - lo) * 0.12, info.digits ? 0.5 : 5);
  lo = Math.max(info.range[0], lo - pad); hi += pad;
  const t0 = points[0].at, t1 = points[points.length - 1].at;
  const x = (at: number) => L + ((at - t0) / (t1 - t0)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const label = (at: number) => (hours > 24 ? fmtDateTime(new Date(at)) : fmtTime(at));
  const active = hover === null ? null : points[Math.min(hover, points.length - 1)];
  const last = points[points.length - 1];

  const seek = (clientX: number) => {
    const box = svg.current!.getBoundingClientRect();
    const at = t0 + (((clientX - box.left) / box.width) * W - L) / (W - L - R) * (t1 - t0);
    let best = 0;
    points.forEach((p, i) => { if (Math.abs(p.at - at) < Math.abs(points[best].at - at)) best = i; });
    setHover(best);
  };

  return (
    <figure className="p-4">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold">{info.label}{info.unit && ` (${info.unit})`}</span>
        <span className="text-sm text-soft tabular-nums" aria-live="off"><strong className="text-ink">{fmtReading(type, (active ?? last).value)}</strong> {active ? `at ${label(active.at)}` : "latest"}</span>
      </figcaption>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="mt-2 block w-full touch-pan-y" role="img" tabIndex={0}
        aria-label={`${info.label} from ${label(t0)} to ${label(t1)}: lowest ${fmtReading(type, Math.min(...values))}, highest ${fmtReading(type, Math.max(...values))}. Use the arrow keys to read values.`}
        onPointerMove={(e) => seek(e.clientX)} onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
        onKeyDown={(e) => {
          const move = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
          if (move) { e.preventDefault(); setHover((h) => Math.min(points.length - 1, Math.max(0, (h ?? points.length - 1) + move))); }
        }}>
        {ticksFor(lo, hi).map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3e9f4" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize={12} fill="#50608a">{Number(v.toFixed(2)).toLocaleString("en-GB")}</text></g>
        ))}
        <text x={L} y={H - 6} fontSize={12} fill="#50608a">{label(t0)}</text>
        <text x={W - R} y={H - 6} fontSize={12} fill="#50608a" textAnchor="end">{label(t1)}</text>
        {showLimit && <g><line x1={L} x2={W - R} y1={y(max!)} y2={y(max!)} stroke="#b8242f" strokeWidth={1.25} /><text x={L + 4} y={y(max!) - 5} fontSize={12} fill="#b8242f">Limit {max}</text></g>}
        <polyline points={points.map((p) => `${x(p.at).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ")} fill="none" stroke="#2456c7" strokeWidth={2} strokeLinejoin="round" />
        {active && <g><line x1={x(active.at)} x2={x(active.at)} y1={T} y2={H - B} stroke="#50608a" /><circle cx={x(active.at)} cy={y(active.value)} r={5} fill="#2456c7" stroke="#fff" strokeWidth={2} /></g>}
      </svg>
    </figure>
  );
}

const RANGES = [[1, "1 hour"], [6, "6 hours"], [24, "24 hours"], [168, "7 days"]] as const;

export function RoomHistory({ roomId, initial, limits }: { roomId: number; initial: History; limits: Partial<Record<DeviceType, number | null>> }) {
  const [hours, setHours] = useState(24);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const request = useRef(0);

  const load = async (range: number) => {
    const mine = ++request.current;
    try {
      const response = await fetch(`/api/lab/${roomId}?hours=${range}`);
      if (!response.ok) throw new Error();
      const next = await response.json();
      if (mine === request.current) { setData(next); setFailed(false); }
    } catch { if (mine === request.current) setFailed(true); }
    finally { if (mine === request.current) setLoading(false); }
  };
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) void load(hours); }, 60_000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hours, roomId]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Time range">
        {RANGES.map(([value, name]) => (
          <button key={value} type="button" aria-pressed={hours === value} onClick={() => { setHours(value); setLoading(true); void load(value); }}
            className={`btn-quiet ${hours === value ? "!border-ink !bg-ink !text-white" : ""}`}>{name}</button>
        ))}
        {failed && <span role="alert" className="text-sm font-medium text-alarm">Couldn&apos;t load this period. Try again.</span>}
      </div>
      <div className={`grid border-t border-l border-line lg:grid-cols-2 ${loading ? "opacity-50" : ""}`}>
        {SHOWN.map((type) => <div key={type} className="min-w-0 border-r border-b border-line bg-white"><Chart type={type} points={data[type] ?? []} hours={hours} max={limits[type] ?? null} /></div>)}
      </div>
      <details className="mt-3">
        <summary className="link w-fit text-sm">Show as a table</summary>
        <div className="mt-2 max-h-80 overflow-auto border border-line bg-white">
          <table className="w-full text-left text-sm tabular-nums [&_td]:px-3 [&_td]:py-1.5 [&_th]:px-3 [&_th]:py-2">
            <thead className="sticky top-0 bg-sheet"><tr><th scope="col">Time</th>{SHOWN.map((s) => <th key={s} scope="col">{deviceInfo[s].label}</th>)}</tr></thead>
            <tbody>
              {(data.temperature ?? []).slice().reverse().map((p) => (
                <tr key={p.at} className="border-t border-line"><td suppressHydrationWarning>{fmtDateTime(new Date(p.at))}</td>{SHOWN.map((s) => { const v = data[s]?.find((q) => q.at === p.at); return <td key={s}>{v ? fmtReading(s, v.value) : "None"}</td>; })}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
