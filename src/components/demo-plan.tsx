"use client";

import { useState } from "react";
import { FloorPlan, type PlanRoom } from "./floor-plan";

const room = (id: number, name: string, box: [number, number, number, number], temperature: number, people: number, lit: boolean, locked = !lit): PlanRoom => ({ id, number: `L10${id}`, name, box: { x: box[0], y: box[1], w: box[2], h: box[3] }, temperature, people, lit, locked, alert: false });
const start = [
  room(1, "IoT Lab", [0, 0, 44, 28], 23.8, 14, true),
  room(2, "Computer Lab", [44, 0, 42, 28], 24.6, 31, true),
  room(3, "Server Room", [86, 0, 34, 28], 21.2, 0, false),
  room(4, "Electronics Workshop", [0, 38, 40, 28], 26.9, 0, false),
  room(5, "Research Studio", [40, 38, 38, 28], 24.1, 5, true),
  room(6, "Seminar Room", [78, 38, 42, 28], 27.3, 0, false),
];

/** Example data only. Real room conditions are never shown to signed-out visitors. */
export function DemoPlan() {
  const [rooms, setRooms] = useState(start);
  return (
    <div>
      <div className="border border-[#a9c0f2]/40"><FloorPlan rooms={rooms} width={120} height={66} onPick={(id) => setRooms((all) => all.map((r) => (r.id === id ? { ...r, lit: !r.lit } : r)))} /></div>
      <p className="mt-3 text-[15px] text-[#dbe6ff]">Example plan. Select a room to switch its lights.</p>
    </div>
  );
}
