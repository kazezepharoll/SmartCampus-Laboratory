"use client";

import Link from "next/link";
import type { Box } from "@/lib/rooms";

export type PlanRoom = { id: number; number: string; name: string; box: Box; lit: boolean; locked: boolean; temperature: number; people: number; alert: boolean; closed?: boolean };

function Room({ room }: { room: PlanRoom }) {
  const { x, y, w, h } = room.box;
  const ink = room.lit ? "#12204a" : "#ffffff";
  const above = y === 0; // rooms above the corridor have their door in the bottom wall
  const wall = above ? y + h : y;
  const hinge = x + w - 13;
  const out = above ? 1 : -1;
  return (
    <>
      <rect className="room-fill" x={x} y={y} width={w} height={h} fill={room.lit ? "#ffcb45" : "#16357f"} stroke="#dbe6ff" strokeWidth={0.55} />
      {/* doorway, then the door: closed when locked, swung open when unlocked */}
      <line x1={hinge} x2={hinge + 7} y1={wall} y2={wall} stroke="#102966" strokeWidth={0.9} />
      {!room.locked && <path d={`M ${hinge + 7} ${wall} A 7 7 0 0 ${above ? 1 : 0} ${hinge} ${wall + out * 7}`} fill="none" stroke="#a9c0f2" strokeWidth={0.25} strokeDasharray="0.9 0.7" />}
      <line className="door-leaf" x1={hinge} x2={hinge + 7} y1={wall} y2={wall} stroke={room.locked ? "#dbe6ff" : "#ffcb45"} strokeWidth={0.75} style={{ transformOrigin: `${hinge}px ${wall}px`, transform: room.locked ? "none" : `rotate(${out * 90}deg)` }} />
      <text x={x + 2.6} y={y + 5.4} fontSize={3.1} fontWeight={650} fill={ink}>{room.name}</text>
      <text x={x + 2.6} y={y + 9.2} fontSize={2.5} fill={ink} opacity={0.85}>{room.number}{room.closed ? " (closed)" : ""}</text>
      <text x={x + 2.6} y={y + 21} fontSize={7} fontWeight={600} fill={ink} style={{ fontStretch: "110%", fontVariantNumeric: "tabular-nums" }}>{room.temperature.toFixed(1)}°</text>
      <text x={x + 2.6} y={y + 25.2} fontSize={2.5} fill={ink} opacity={0.9}>{room.people === 0 ? "Empty" : room.people === 1 ? "1 person" : `${room.people} people`}</text>
      {room.alert && (
        <g>
          <rect x={x + 0.9} y={y + 0.9} width={w - 1.8} height={h - 1.8} fill="none" stroke="#ff6b6b" strokeWidth={0.9} />
          <rect x={x + w - 13.4} y={y + h - 7.2} width={10.6} height={4.6} fill="#b8242f" />
          <text x={x + w - 8.1} y={y + h - 4} fontSize={2.7} fontWeight={700} fill="#fff" textAnchor="middle">Alert</text>
        </g>
      )}
    </>
  );
}

const describe = (r: PlanRoom) => `${r.name}, ${r.temperature.toFixed(1)} degrees, ${r.people} people, lights ${r.lit ? "on" : "off"}, door ${r.locked ? "locked" : "unlocked"}${r.alert ? ", alert" : ""}`;

/** The lab drawn as a blueprint. Lit rooms glow, unlocked doors stand open. */
export function FloorPlan({ rooms, width, height, onPick }: { rooms: PlanRoom[]; width: number; height: number; onPick?: (id: number) => void }) {
  return (
    <div className="on-blueprint blueprint-grid overflow-x-auto p-3 sm:p-5">
      <svg viewBox={`-1 -1 ${width + 2} ${height + 2}`} className="block w-full min-w-[620px]" role="group" aria-label="Floor plan of the lab">
        <rect x={0} y={0} width={width} height={height} fill="#102966" stroke="#dbe6ff" strokeWidth={1.1} />
        <text x={3} y={34} fontSize={2.6} fill="#a9c0f2">Corridor</text>
        {rooms.map((room) => onPick ? (
          <g key={room.id} role="button" tabIndex={0} aria-pressed={room.lit} aria-label={`Lights in ${room.name}`} className="cursor-pointer"
            onClick={() => onPick(room.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(room.id); } }}>
            <Room room={room} />
          </g>
        ) : (
          <Link key={room.id} href={`/lab/${room.id}`} aria-label={describe(room)}><Room room={room} /></Link>
        ))}
      </svg>
    </div>
  );
}
