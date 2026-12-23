import "server-only";
import { and, asc, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import type { CurrentUser } from "./auth";
import { can } from "./roles";
import { isSensor, OFFLINE_AFTER_MS, type DeviceType } from "./devices";
import { layoutPlan, type Box } from "./rooms";

export type LabDevice = { id: number; type: DeviceType; value: number; setpoint: number | null; minOk: number | null; maxOk: number | null; simulated: boolean; offline: boolean };
export type LabAlert = { id: number; roomId: number; type: DeviceType; message: string; openedAt: string; acknowledged: boolean };
export type LabRoom = { id: number; number: string; name: string; type: string; capacity: number; open: boolean; autoMode: boolean; box: Box; devices: LabDevice[]; alerts: LabAlert[]; mayUnlock: boolean };
export type LabSnapshot = { at: string; width: number; height: number; rooms: LabRoom[] };

export async function labSnapshot(user: CurrentUser): Promise<LabSnapshot> {
  const db = await getDb();
  const [rooms, devices, open, grants] = await Promise.all([
    db.select().from(t.rooms).orderBy(asc(t.rooms.number)),
    db.select({ device: t.devices, seen: t.boards.lastSeen }).from(t.devices).leftJoin(t.boards, eq(t.boards.id, t.devices.boardId)).orderBy(asc(t.devices.id)),
    db.select({ alert: t.alerts, roomId: t.devices.roomId, type: t.devices.type }).from(t.alerts).innerJoin(t.devices, eq(t.devices.id, t.alerts.deviceId)).where(isNull(t.alerts.resolvedAt)).orderBy(desc(t.alerts.openedAt)),
    db.select().from(t.accessGrants).where(eq(t.accessGrants.userId, user.id)),
  ]);
  const plan = layoutPlan(rooms);
  const now = Date.now();
  const control = can(user.role, "devices.control");
  return {
    at: new Date(now).toISOString(), width: plan.width, height: plan.height,
    rooms: plan.placed.map((r) => ({
      id: r.id, number: r.number, name: r.name, type: r.type, capacity: r.capacity, open: r.open, autoMode: r.autoMode, box: r.box,
      mayUnlock: control || grants.some((g) => g.roomId === r.id),
      devices: devices.filter((d) => d.device.roomId === r.id).map(({ device: d, seen }) => ({
        id: d.id, type: d.type, value: d.value, setpoint: d.setpoint, minOk: d.minOk, maxOk: d.maxOk, simulated: d.boardId === null,
        offline: d.boardId !== null && isSensor(d.type) && (!seen || now - seen.getTime() > OFFLINE_AFTER_MS),
      })),
      alerts: open.filter((a) => a.roomId === r.id).map((a) => ({ id: a.alert.id, roomId: a.roomId, type: a.type, message: a.alert.message, openedAt: a.alert.openedAt.toISOString(), acknowledged: a.alert.acknowledgedBy !== null })),
    })),
  };
}

export type History = Partial<Record<DeviceType, { at: number; value: number }[]>>;
export async function roomHistory(roomId: number, hours: number): Promise<History> {
  const db = await getDb();
  const bucket = Math.max(30, Math.round((hours * 3600) / 144));
  const slot = sql<number>`floor(extract(epoch from ${t.readings.at}) / ${sql.raw(String(bucket))})`;
  const rows = await db.select({ type: t.devices.type, slot, value: sql<number>`avg(${t.readings.value})` })
    .from(t.readings).innerJoin(t.devices, eq(t.devices.id, t.readings.deviceId))
    .where(and(eq(t.devices.roomId, roomId), gte(t.readings.at, new Date(Date.now() - hours * 3600_000))))
    .groupBy(t.devices.type, slot).orderBy(slot);
  const out: History = {};
  for (const r of rows) (out[r.type] ??= []).push({ at: Number(r.slot) * bucket * 1000, value: Number(r.value) });
  return out;
}

/** Total power drawn by every room, in ten-minute steps over the last day. */
export async function labPower(): Promise<{ at: number; value: number }[]> {
  const db = await getDb();
  const slot = sql<number>`floor(extract(epoch from ${t.readings.at}) / 600)`;
  const rows = await db.select({ slot, value: sql<number>`avg(${t.readings.value})` }).from(t.readings).innerJoin(t.devices, eq(t.devices.id, t.readings.deviceId))
    .where(and(eq(t.devices.type, "power"), gte(t.readings.at, new Date(Date.now() - 24 * 3600_000)))).groupBy(t.readings.deviceId, slot).orderBy(slot);
  const total = new Map<number, number>();
  for (const r of rows) total.set(Number(r.slot), (total.get(Number(r.slot)) ?? 0) + Number(r.value));
  // The newest step may not have heard from every room yet, which would look like a drop.
  return [...total].map(([s, value]) => ({ at: s * 600_000, value })).slice(0, -1);
}

/** People see their own work; managers see their team's; leadership sees everything. */
export const proposalScope = (user: CurrentUser) =>
  user.role === "director" || user.role === "vice_rector" ? undefined
    : user.role === "team_manager" && user.teamId ? sql`(${t.proposals.authorId} = ${user.id} or ${t.proposals.teamId} = ${user.teamId})`
    : eq(t.proposals.authorId, user.id);

export const reportScope = (user: CurrentUser) =>
  can(user.role, "reports.all") ? undefined
    : user.role === "team_manager" && user.teamId ? sql`(${t.reports.authorId} = ${user.id} or ${t.reports.teamId} = ${user.teamId})`
    : eq(t.reports.authorId, user.id);

/** A file is readable by whoever can read the record it is attached to. */
export async function canReadFile(fileId: number, user: CurrentUser | null): Promise<boolean> {
  const db = await getDb();
  const [post] = await db.select({ published: t.posts.published }).from(t.posts).where(eq(t.posts.fileId, fileId));
  if (post?.published) return true;
  if (!user) return false;
  if (post) return can(user.role, "posts.write");
  const found = await Promise.all([
    db.select({ id: t.products.id }).from(t.products).where(eq(t.products.fileId, fileId)),
    db.select({ id: t.constraints.id }).from(t.constraints).where(eq(t.constraints.fileId, fileId)),
    can(user.role, "proposals.view") ? db.select({ id: t.proposals.id }).from(t.proposals).where(and(eq(t.proposals.fileId, fileId), proposalScope(user))) : [],
    db.select({ id: t.reports.id }).from(t.reports).where(and(eq(t.reports.fileId, fileId), reportScope(user))),
  ]);
  return found.some((rows) => rows.length > 0);
}
