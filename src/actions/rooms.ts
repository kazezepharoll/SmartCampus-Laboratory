"use server";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull, lt, ne } from "drizzle-orm";
import { z } from "zod";
import { schema as t, type DB } from "@/db";
import { addDevices } from "@/db/seed";
import { id, localDateTime, optionalId, Problem, run, text, type Result } from "@/lib/action";
import { deviceInfo, isSensor, SENSORS } from "@/lib/devices";
import { audit, notifyRoles, notifyUsers } from "@/lib/notify";
import { can, rolesWith } from "@/lib/roles";
import { ROOM_TYPES } from "@/lib/rooms";
import { fmtDateTime } from "@/lib/site";

const roomType = z.enum(ROOM_TYPES, { error: "Choose a room type." });
const capacity = z.coerce.number({ error: "Enter how many people the room holds." }).int().min(1, "Capacity must be at least 1.").max(1000, "Capacity must be 1000 or less.");

export async function createRoom(_: Result, form: FormData) {
  return run("rooms.manage", z.object({ number: text("a room number", 20), name: text("a room name", 60), type: roomType, capacity, labId: optionalId }), form, async ({ db, user, input }) => {
    const [taken] = await db.select({ id: t.rooms.id }).from(t.rooms).where(eq(t.rooms.number, input.number));
    if (taken) throw new Problem(`Room ${input.number} already exists.`);
    await db.transaction(async (tx) => {
      const [room] = await tx.insert(t.rooms).values(input).returning();
      await addDevices(tx, room.id);
    });
    await audit(db, user.id, `Added room ${input.number}`);
    return `Room ${input.number} added, with simulated devices.`;
  });
}

export async function setRoomOpen(_: Result, form: FormData) {
  return run("rooms.manage", z.object({ roomId: id, open: z.enum(["true", "false"]) }), form, async ({ db, user, input }) => {
    const [room] = await db.update(t.rooms).set({ open: input.open === "true" }).where(eq(t.rooms.id, input.roomId)).returning();
    if (!room) throw new Problem("That room no longer exists.");
    await audit(db, user.id, `${room.open ? "Reopened" : "Closed"} room ${room.number}`);
    return room.open ? "Room reopened for booking." : "Room closed. New bookings are blocked.";
  });
}

export async function requestRoom(_: Result, form: FormData) {
  return run("rooms.request", z.object({ name: text("a room name", 60), type: roomType, capacity, reason: text("a reason", 1000) }), form, async ({ db, user, input }) => {
    await db.insert(t.roomRequests).values({ ...input, requesterId: user.id });
    await notifyRoles(db, rolesWith("rooms.decide"), `${user.name} requested a new room: ${input.name}`, "/rooms");
    return "Request sent to the director.";
  });
}

export async function decideRoomRequest(_: Result, form: FormData) {
  return run("rooms.decide", z.object({ requestId: id, decision: z.enum(["approved", "rejected"]) }), form, async ({ db, user, input }) => {
    const [request] = await db.update(t.roomRequests).set({ status: input.decision }).where(and(eq(t.roomRequests.id, input.requestId), eq(t.roomRequests.status, "pending"))).returning();
    if (!request) throw new Problem("Someone already decided this request.");
    await notifyUsers(db, [request.requesterId], `Your room request "${request.name}" was ${input.decision}`, "/rooms");
    if (input.decision === "approved") await notifyRoles(db, rolesWith("rooms.manage"), `Approved: set up the new room "${request.name}"`, "/rooms");
    await audit(db, user.id, `Room request "${request.name}" ${input.decision}`);
    return `Request ${input.decision}.`;
  });
}

/** Locks the room row so two approvals can't both take the same slot. */
async function assertFree(tx: DB, roomId: number, startsAt: Date, endsAt: Date, ignoreId = 0) {
  const [room] = await tx.select().from(t.rooms).where(eq(t.rooms.id, roomId)).for("update");
  if (!room) throw new Problem("That room no longer exists.");
  if (!room.open) throw new Problem(`${room.name} is closed at the moment. Choose another room.`);
  const [clash] = await tx.select().from(t.bookings).where(and(
    eq(t.bookings.roomId, roomId), eq(t.bookings.status, "approved"), ne(t.bookings.id, ignoreId), lt(t.bookings.startsAt, endsAt), gt(t.bookings.endsAt, startsAt),
  )).limit(1);
  if (clash) throw new Problem(`${room.name} is already booked from ${fmtDateTime(clash.startsAt)} to ${fmtDateTime(clash.endsAt)}.`);
  return room;
}

export async function bookRoom(_: Result, form: FormData) {
  return run("bookings.create", z.object({ roomId: id, purpose: text("a purpose", 200), startsAt: localDateTime, endsAt: localDateTime }), form, async ({ db, user, input }) => {
    const length = input.endsAt.getTime() - input.startsAt.getTime();
    if (length <= 0) throw new Problem("The end time must be after the start time.");
    if (length > 12 * 3600_000) throw new Problem("Book at most 12 hours at a time.");
    if (input.startsAt.getTime() < Date.now() - 5 * 60_000) throw new Problem("Choose a start time in the future.");
    const direct = can(user.role, "bookings.approve");
    const room = await db.transaction(async (tx) => {
      const free = await assertFree(tx, input.roomId, input.startsAt, input.endsAt);
      await tx.insert(t.bookings).values({ ...input, userId: user.id, status: direct ? "approved" : "pending" });
      return free;
    });
    if (direct) return `${room.name} booked.`;
    await notifyRoles(db, ["resource_manager"], `${user.name} asked to book ${room.name}, ${fmtDateTime(input.startsAt)}`, "/bookings");
    return "Booking requested. You'll be notified when it's decided.";
  });
}

export async function decideBooking(_: Result, form: FormData) {
  return run("bookings.approve", z.object({ bookingId: id, decision: z.enum(["approved", "rejected"]) }), form, async ({ db, input }) => {
    const booking = await db.transaction(async (tx) => {
      const [current] = await tx.select().from(t.bookings).where(eq(t.bookings.id, input.bookingId));
      if (!current) throw new Problem("That booking no longer exists.");
      if (input.decision === "approved") await assertFree(tx, current.roomId, current.startsAt, current.endsAt, current.id);
      const [updated] = await tx.update(t.bookings).set({ status: input.decision }).where(and(eq(t.bookings.id, current.id), eq(t.bookings.status, "pending"))).returning();
      if (!updated) throw new Problem("Someone already decided this booking.");
      return updated;
    });
    await notifyUsers(db, [booking.userId], `Your booking for ${fmtDateTime(booking.startsAt)} was ${input.decision}`, "/bookings");
    return `Booking ${input.decision}.`;
  });
}

export async function cancelBooking(_: Result, form: FormData) {
  return run("bookings.create", z.object({ bookingId: id }), form, async ({ db, user, input }) => {
    const mine = can(user.role, "bookings.approve") ? undefined : eq(t.bookings.userId, user.id);
    const [booking] = await db.update(t.bookings).set({ status: "cancelled" })
      .where(and(eq(t.bookings.id, input.bookingId), mine, ne(t.bookings.status, "rejected"), gt(t.bookings.endsAt, new Date()))).returning();
    if (!booking) throw new Problem("That booking can't be cancelled.");
    if (booking.userId !== user.id) await notifyUsers(db, [booking.userId], `Your booking for ${fmtDateTime(booking.startsAt)} was cancelled`, "/bookings");
    return "Booking cancelled.";
  });
}

export async function switchDevice(_: Result, form: FormData) {
  return run("lab.view", z.object({ deviceId: id, value: z.enum(["0", "1"]) }), form, async ({ db, user, input }) => {
    const [row] = await db.select({ device: t.devices, room: t.rooms }).from(t.devices).innerJoin(t.rooms, eq(t.rooms.id, t.devices.roomId)).where(eq(t.devices.id, input.deviceId));
    if (!row || isSensor(row.device.type)) throw new Problem("That device can't be switched.");
    if (!can(user.role, "devices.control")) {
      const [grant] = await db.select().from(t.accessGrants).where(and(eq(t.accessGrants.roomId, row.room.id), eq(t.accessGrants.userId, user.id)));
      if (row.device.type !== "lock" || !grant) throw new Problem("You don't have access to control this room.");
    }
    const value = Number(input.value);
    await db.transaction(async (tx) => {
      if (row.device.type !== "lock") await tx.update(t.rooms).set({ autoMode: false }).where(eq(t.rooms.id, row.room.id));
      await tx.update(t.devices).set({ value, updatedAt: new Date() }).where(eq(t.devices.id, row.device.id));
    });
    const done = row.device.type === "lock" ? (value ? "locked" : "unlocked") : value ? "on" : "off";
    await audit(db, user.id, `${row.room.number}: ${deviceInfo[row.device.type].label.toLowerCase()} ${done}`);
    return `${deviceInfo[row.device.type].label} ${done}.`;
  });
}

export async function setAutoMode(_: Result, form: FormData) {
  return run("devices.control", z.object({ roomId: id, on: z.enum(["true", "false"]) }), form, async ({ db, user, input }) => {
    const [room] = await db.update(t.rooms).set({ autoMode: input.on === "true" }).where(eq(t.rooms.id, input.roomId)).returning();
    if (!room) throw new Problem("That room no longer exists.");
    await audit(db, user.id, `${room.number}: automatic control ${room.autoMode ? "on" : "off"}`);
    return room.autoMode ? "Automatic control is on." : "Automatic control is off.";
  });
}

export async function setSetpoint(_: Result, form: FormData) {
  const range = "Choose a target between 16 and 30 °C.";
  return run("devices.control", z.object({ deviceId: id, setpoint: z.coerce.number({ error: range }).min(16, range).max(30, range) }), form, async ({ db, input }) => {
    await db.update(t.devices).set({ setpoint: input.setpoint }).where(and(eq(t.devices.id, input.deviceId), eq(t.devices.type, "ac")));
    return `Target set to ${input.setpoint} °C.`;
  });
}

const limit = z.string().transform((v, ctx) => {
  if (v.trim() === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n)) { ctx.addIssue("Enter limits as numbers, or leave them empty."); return z.NEVER; }
  return n;
});
export async function setLimits(_: Result, form: FormData) {
  return run("devices.manage", z.object({ deviceId: id, minOk: limit, maxOk: limit }), form, async ({ db, input }) => {
    if (input.minOk !== null && input.maxOk !== null && input.minOk >= input.maxOk) throw new Problem("The lower limit must be below the upper limit.");
    const [device] = await db.update(t.devices).set({ minOk: input.minOk, maxOk: input.maxOk }).where(eq(t.devices.id, input.deviceId)).returning();
    if (!device) throw new Problem("That device no longer exists.");
    return `${deviceInfo[device.type].label} limits saved.`;
  });
}

export async function testFault(_: Result, form: FormData) {
  return run("devices.manage", z.object({ roomId: id, type: z.enum(["temperature", "co2"]) }), form, async ({ db, user, input }) => {
    const [device] = await db.update(t.devices).set({ faultUntil: new Date(Date.now() + 3 * 60_000) })
      .where(and(eq(t.devices.roomId, input.roomId), eq(t.devices.type, input.type), isNull(t.devices.boardId))).returning();
    if (!device) throw new Problem("Tests only work on simulated sensors.");
    await audit(db, user.id, `Started a ${deviceInfo[input.type].label} alert test in room #${input.roomId}`);
    return "Test started. The reading climbs over the next minute or two, then recovers.";
  });
}

export async function acknowledgeAlert(_: Result, form: FormData) {
  return run("devices.control", z.object({ alertId: id }), form, async ({ db, user, input }) => {
    await db.update(t.alerts).set({ acknowledgedBy: user.id }).where(and(eq(t.alerts.id, input.alertId), isNull(t.alerts.acknowledgedBy)));
    return "Alert acknowledged.";
  });
}

export async function addBoard(_: Result, form: FormData): Promise<Result> {
  const sensors = form.getAll("sensors").filter((s): s is (typeof SENSORS)[number] => (SENSORS as readonly unknown[]).includes(s));
  return run("devices.manage", z.object({ roomId: id, name: text("a board name", 60) }), form, async ({ db, user, input }) => {
    if (!sensors.length) throw new Problem("Choose at least one sensor the board will report.");
    const key = `scl_${randomBytes(24).toString("base64url")}`;
    await db.transaction(async (tx) => {
      const [board] = await tx.insert(t.boards).values({ ...input, keyHash: createHash("sha256").update(key).digest("hex") }).returning();
      for (const type of sensors) {
        await tx.update(t.devices).set({ boardId: board.id, faultUntil: null }).where(and(eq(t.devices.roomId, input.roomId), eq(t.devices.type, type)));
      }
    });
    await audit(db, user.id, `Registered board "${input.name}"`);
    return { ok: "Board registered. Copy its key now. It won't be shown again.", secret: key };
  });
}

export async function removeBoard(_: Result, form: FormData) {
  return run("devices.manage", z.object({ boardId: id }), form, async ({ db, user, input }) => {
    const [board] = await db.delete(t.boards).where(eq(t.boards.id, input.boardId)).returning();
    if (!board) throw new Problem("That board was already removed.");
    await audit(db, user.id, `Removed board "${board.name}"`);
    return "Board removed. Its sensors are simulated again and its key no longer works.";
  });
}

export async function grantAccess(_: Result, form: FormData) {
  return run("access.manage", z.object({ roomId: id, userId: id }), form, async ({ db, user, input }) => {
    const [room] = await db.select().from(t.rooms).where(eq(t.rooms.id, input.roomId));
    const [person] = await db.select().from(t.users).where(eq(t.users.id, input.userId));
    if (!room || !person) throw new Problem("Choose a person and a room.");
    await db.insert(t.accessGrants).values(input).onConflictDoNothing();
    await notifyUsers(db, [person.id], `You can now unlock ${room.name}`, `/lab/${room.id}`);
    await audit(db, user.id, `Gave ${person.name} access to ${room.number}`);
    return `${person.name} can now unlock ${room.name}.`;
  });
}

export async function revokeAccess(_: Result, form: FormData) {
  return run("access.manage", z.object({ grantId: id }), form, async ({ db, user, input }) => {
    const [grant] = await db.delete(t.accessGrants).where(eq(t.accessGrants.id, input.grantId)).returning();
    if (!grant) throw new Problem("That access was already removed.");
    await audit(db, user.id, `Removed access: person #${grant.userId}, room #${grant.roomId}`);
    return "Access removed.";
  });
}
