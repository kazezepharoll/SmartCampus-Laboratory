import { and, eq, gt, isNull, lt, lte } from "drizzle-orm";
import { getDb, type DB } from "../db";
import * as t from "../db/schema";
import { deviceInfo, fmtReading, isSensor, type DeviceType } from "./devices";
import { notifyRoles } from "./notify";
import { rolesWith } from "./roles";
import { baseLoadFor } from "./rooms";
import { breach, stepRoom, type RoomState } from "./simulation";
import { campusClock } from "./site";

type Device = typeof t.devices.$inferSelect;
type Room = typeof t.rooms.$inferSelect;

export const TICK_MS = 5000;
const SAVE_EVERY = 6; // store a reading every 30 seconds
const KEEP_MS = 7 * 86400_000;

/** Opens or closes the alert for one sensor. Shared by the simulator and real boards. */
export async function checkLimits(db: DB, room: Pick<Room, "id" | "number" | "name">, device: Device, value: number) {
  const [open] = await db.select().from(t.alerts).where(and(eq(t.alerts.deviceId, device.id), isNull(t.alerts.resolvedAt))).limit(1);
  const side = breach(value, { min: device.minOk, max: device.maxOk }, !!open);
  if (side && !open) {
    const limit = side === "high" ? device.maxOk! : device.minOk!;
    const message = `${deviceInfo[device.type].label} is ${fmtReading(device.type, value)}, ${side === "high" ? "above" : "below"} the limit of ${fmtReading(device.type, limit)}`;
    await db.insert(t.alerts).values({ deviceId: device.id, message });
    const [recent] = await db.select({ id: t.alerts.id }).from(t.alerts)
      .where(and(eq(t.alerts.deviceId, device.id), gt(t.alerts.resolvedAt, new Date(Date.now() - 3600_000)))).limit(1);
    // A sensor that keeps crossing its limit sends one notification an hour, not dozens.
    if (!recent) await notifyRoles(db, rolesWith("devices.control"), `${room.number} ${room.name}: ${message}`, `/lab/${room.id}`);
  } else if (!side && open) {
    await db.update(t.alerts).set({ resolvedAt: new Date() }).where(eq(t.alerts.id, open.id));
  }
}

export async function simulateTick(db: DB, save: boolean, now = new Date()) {
  const [rooms, devices, booked] = await Promise.all([
    db.select().from(t.rooms),
    db.select().from(t.devices),
    db.select({ roomId: t.bookings.roomId }).from(t.bookings).where(and(eq(t.bookings.status, "approved"), lte(t.bookings.startsAt, now), gt(t.bookings.endsAt, now))),
  ]);
  const busy = new Set(booked.map((b) => b.roomId));

  for (const room of rooms) {
    const own = devices.filter((d) => d.roomId === room.id);
    if (!own.some((d) => d.boardId === null)) continue;
    const before = Object.fromEntries(own.map((d) => [d.type, d.value])) as RoomState;
    const after = stepRoom(before, {
      ...campusClock(now), capacity: room.capacity, booked: busy.has(room.id), autoMode: room.autoMode, baseLoad: baseLoadFor(room.type),
      setpoint: own.find((d) => d.type === "ac")?.setpoint ?? 24,
      faults: new Set(own.filter((d) => d.faultUntil && d.faultUntil > now).map((d) => d.type)),
    }, 1);
    for (const device of own) {
      const type: DeviceType = device.type;
      // Boards own their sensor values; automatic mode still decides lights and cooling.
      if (device.boardId !== null && isSensor(type)) continue;
      if (type === "lock") continue;
      if (!isSensor(type)) {
        // Compare with the value we read, so a switch pressed during this tick is kept.
        if (after[type] !== before[type]) await db.update(t.devices).set({ value: after[type], updatedAt: now }).where(and(eq(t.devices.id, device.id), eq(t.devices.value, device.value)));
        continue;
      }
      await db.update(t.devices).set({ value: after[type], updatedAt: now }).where(and(eq(t.devices.id, device.id), isNull(t.devices.boardId)));
      if (save) await db.insert(t.readings).values({ deviceId: device.id, value: after[type], at: now });
      await checkLimits(db, room, device, after[type]);
    }
  }
}

export function startMonitor() {
  const store = globalThis as unknown as { __scl_monitor?: NodeJS.Timeout };
  if (store.__scl_monitor) return;
  let running = false;
  let count = 0;
  store.__scl_monitor = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const db = await getDb();
      count++;
      if (process.env.SIMULATOR !== "off") await simulateTick(db, count % SAVE_EVERY === 0);
      if (count % 720 === 1) await db.delete(t.readings).where(lt(t.readings.at, new Date(Date.now() - KEEP_MS)));
    } catch (error) {
      console.error("Lab monitor tick failed", error);
    } finally {
      running = false;
    }
  }, TICK_MS);
}
