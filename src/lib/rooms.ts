export const ROOM_TYPES = ["Laboratory", "Workshop", "Server room", "Office", "Seminar room", "Storage"] as const;

/** Standing electrical load in watts, used by the simulation. */
export const baseLoadFor = (type: string) => (type === "Server room" ? 2400 : type === "Workshop" ? 180 : 90);

type Placed = { planX: number | null; planY: number | null; planW: number | null; planH: number | null };
export type Box = { x: number; y: number; w: number; h: number };

/** Rooms without a drawn position are laid out in extra rows below the plan. */
export function layoutPlan<T extends Placed>(rooms: T[]): { placed: (T & { box: Box })[]; width: number; height: number } {
  const width = 120;
  let bottom = 0;
  const fixed = rooms.filter((r) => r.planX !== null).map((r) => {
    const box = { x: r.planX!, y: r.planY!, w: r.planW!, h: r.planH! };
    bottom = Math.max(bottom, box.y + box.h);
    return { ...r, box };
  });
  const start = bottom ? bottom + 10 : 0;
  const extra = rooms.filter((r) => r.planX === null).map((r, i, all) => {
    // Three to a row; a shorter last row shares the full width.
    const row = Math.floor(i / 3);
    const w = width / Math.min(3, all.length - row * 3);
    return { ...r, box: { x: (i % 3) * w, y: start + row * 38, w, h: 28 } };
  });
  const height = Math.max(bottom, ...extra.map((r) => r.box.y + r.box.h), 28);
  return { placed: [...fixed, ...extra], width, height };
}
