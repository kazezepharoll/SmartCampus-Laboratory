import { and, eq, inArray } from "drizzle-orm";
import type { DB } from "../db";
import * as t from "../db/schema";
import type { Role } from "./roles";

export async function notifyUsers(db: DB, userIds: (number | null)[], title: string, href: string) {
  const ids = [...new Set(userIds.filter((id): id is number => id !== null))];
  if (ids.length) await db.insert(t.notifications).values(ids.map((userId) => ({ userId, title, href })));
}

export async function notifyRoles(db: DB, roles: Role[], title: string, href: string, except?: number, teamId?: number | null) {
  const rows = await db.select({ id: t.users.id }).from(t.users)
    .where(and(inArray(t.users.role, roles), eq(t.users.active, true), teamId ? eq(t.users.teamId, teamId) : undefined));
  await notifyUsers(db, rows.map((r) => r.id).filter((id) => id !== except), title, href);
}

export const audit = (db: DB, userId: number | null, event: string) => db.insert(t.auditLog).values({ userId, event });
