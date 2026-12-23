"use client";

import Link from "next/link";
import type { Box } from "@/lib/rooms";

export type PlanRoom = { id: number; number: string; name: string; box: Box; lit: boolean; locked: boolean; temperature: number; people: number; alert: boolean; closed?: boolean };

const GAP = 0.9;
const people = (n: number) => (n === 0 ? "Empty" : n === 1 ? "1 person" : `${n} people`);
const describe = (r: PlanRoom) => `${r.name}, ${r.temperature.toFixed(1)} degrees, ${people(r.people)}, lights ${r.lit ? "on" : "off"}, door ${r.locked ? "locked" : "unlocked"}${r.alert ? ", alert" : ""}`;

function Room({ room }: { room: PlanRoom }) {
  const x = room.box.x + GAP, y = room.box.y + GAP, w = room.box.w - GAP * 2, h = room.box.h - GAP * 2;
  const ink = room.lit ? "var(--on-lit)" : "#ffffff";
  const above = room.box.y === 0; // rooms above the corridor have their door in the bottom wall
  const wall = above ? y + h : y;
  const hinge = x + w - 12;
  const out = above ? 1 : -1;
  return (
    <>
      <rect className="plan-room" x={x} y={y} width={w} height={h} rx={1.6} fill={room.lit ? "url(#lamp)" : "var(--room)"} stroke={room.alert ? "var(--plan-alarm)" : "none"} strokeWidth={0.8} />
      <line className="plan-door" x1={hinge} x2={hinge + 6.5} y1={wall} y2={wall} strokeLinecap="round" stroke={room.locked ? "#8f9be0" : "var(--bright)"} strokeWidth={1.1} style={{ transformOrigin: `${hinge}px ${wall}px`, transform: room.locked ? "none" : `rotate(${out * 70}deg)` }} />
      <text x={x + 3} y={y + 6} fontSize={2.9} fontWeight={600} fill={ink}>{room.name}</text>
      <text x={x + 3} y={y + 9.8} fontSize={2.4} fill={ink} opacity={0.8}>{room.number}{room.closed ? ", closed" : ""}</text>
      <text x={x + 2.8} y={y + 19.8} fontSize={7} fontWeight={600} letterSpacing={-0.25} fill={ink} style={{ fontVariantNumeric: "tabular-nums" }}>{room.temperature.toFixed(1)}°</text>
      <text x={x + 3} y={y + 23.8} fontSize={2.5} fill={ink} opacity={0.85}>{people(room.people)}</text>
      {room.alert && <g><rect x={x + w - 12.6} y={y + h - 9.4} width={10} height={4.8} rx={1.2} fill="var(--plan-alarm)" /><text x={x + w - 7.6} y={y + h - 6.1} fontSize={2.6} fontWeight={600} fill="#33060d" textAnchor="middle">Alert</text></g>}
    </>
  );
}

function RoomCard({ room }: { room: PlanRoom }) {
  return (
    <span className={`grid h-full content-between gap-4 rounded-lg p-4 text-left ${room.lit ? "bg-[linear-gradient(150deg,var(--room-lit-edge),var(--room-lit))] text-on-lit" : "bg-[var(--room)] text-white"} ${room.alert ? "outline-2 -outline-offset-2 outline-[var(--plan-alarm)]" : ""}`}>
      <span className="font-semibold">{room.name}</span>
      <span><span className="block text-3xl font-semibold tracking-tight tabular-nums">{room.temperature.toFixed(1)}°</span><span className="text-sm">{room.alert ? "Alert" : people(room.people)}</span></span>
    </span>
  );
}

/** The lab seen from above. Lit rooms glow and unlocked doors stand open. Phones get the same rooms as cards. */
export function FloorPlan({ rooms, width, height, onPick }: { rooms: PlanRoom[]; width: number; height: number; onPick?: (id: number) => void }) {
  return (
    <div className="on-navy rounded-xl bg-[var(--slab)] p-2.5 sm:p-4">
      <svg viewBox={`0 0 ${width} ${height}`} className="hidden w-full sm:block" role="group" aria-label="Floor plan of the lab">
        <defs><linearGradient id="lamp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="var(--room-lit-edge)" /><stop offset="1" stopColor="var(--room-lit)" /></linearGradient></defs>
        <text x={4} y={33.9} fontSize={2.5} fill="#b4bcee">Corridor</text>
        {rooms.map((room) => onPick ? (
          <g key={room.id} role="switch" tabIndex={0} aria-checked={room.lit} aria-label={`Lights in ${room.name}`} className="cursor-pointer"
            onClick={() => onPick(room.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(room.id); } }}><Room room={room} /></g>
        ) : <Link key={room.id} href={`/lab/${room.id}`} aria-label={describe(room)}><Room room={room} /></Link>)}
      </svg>
      <ul className="grid grid-cols-2 gap-2.5 sm:hidden">
        {rooms.map((room) => (
          <li key={room.id}>{onPick
            ? <button type="button" role="switch" aria-checked={room.lit} aria-label={`Lights in ${room.name}`} className="h-full w-full rounded-lg" onClick={() => onPick(room.id)}><RoomCard room={room} /></button>
            : <Link href={`/lab/${room.id}`} aria-label={describe(room)} className="block h-full rounded-lg"><RoomCard room={room} /></Link>}</li>
        ))}
      </ul>
    </div>
  );
}
