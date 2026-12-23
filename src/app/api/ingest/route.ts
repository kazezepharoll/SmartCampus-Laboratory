import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema as t } from "@/db";
import { deviceInfo, SENSORS } from "@/lib/devices";
import { checkLimits } from "@/lib/monitor";

const body = z.object({
  readings: z.partialRecord(z.enum(SENSORS), z.number()).default({}),
});

/** A board posts its readings and receives the switch positions to apply. */
export async function POST(request: Request) {
  const key = request.headers.get("authorization")?.match(/^Bearer (scl_[\w-]{20,60})$/)?.[1];
  if (!key) return Response.json({ error: "Send the board key as a Bearer token." }, { status: 401 });
  const db = await getDb();
  const [board] = await db.select().from(t.boards).where(eq(t.boards.keyHash, createHash("sha256").update(key).digest("hex")));
  if (!board) return Response.json({ error: "Unknown board key." }, { status: 401 });

  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Expected {\"readings\": {\"temperature\": 24.5}} using known sensor names and numbers." }, { status: 400 });

  const [room] = await db.select().from(t.rooms).where(eq(t.rooms.id, board.roomId));
  const devices = await db.select().from(t.devices).where(eq(t.devices.roomId, board.roomId));
  const now = new Date();
  const accepted: string[] = [];
  for (const type of SENSORS) {
    const value = parsed.data.readings[type];
    const device = devices.find((d) => d.type === type && d.boardId === board.id);
    const [lo, hi] = deviceInfo[type].range;
    if (value === undefined || !device || value < lo || value > hi) continue;
    await db.update(t.devices).set({ value, updatedAt: now }).where(eq(t.devices.id, device.id));
    await db.insert(t.readings).values({ deviceId: device.id, value, at: now });
    await checkLimits(db, room, device, value);
    accepted.push(type);
  }
  await db.update(t.boards).set({ lastSeen: now }).where(eq(t.boards.id, board.id));

  const state = (type: string) => devices.find((d) => d.type === type);
  return Response.json({
    accepted,
    commands: { light: state("light")?.value === 1, ac: state("ac")?.value === 1, acTarget: state("ac")?.setpoint ?? null, locked: state("lock")?.value !== 0 },
  });
}
