import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { can, type Capability } from "./roles";
import { sessionSecret } from "./secret";

const COOKIE = "scl_session";
const HOURS = 12;

export async function startSession(userId: number, version: number) {
  const token = await new SignJWT({ v: version }).setProtectedHeader({ alg: "HS256" }).setSubject(String(userId)).setIssuedAt().setExpirationTime(`${HOURS}h`).sign(sessionSecret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: HOURS * 3600 });
}
export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** The signed-in person, read from the database each request so role changes and deactivation apply at once. */
export const currentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, sessionSecret(), { algorithms: ["HS256"] });
    const db = await getDb();
    const [user] = await db.select({
      id: t.users.id, name: t.users.name, email: t.users.email, role: t.users.role, teamId: t.users.teamId, phone: t.users.phone, active: t.users.active, version: t.users.sessionVersion,
    }).from(t.users).where(eq(t.users.id, Number(payload.sub)));
    return user && user.active && user.version === payload.v ? user : null;
  } catch {
    return null;
  }
});
export type CurrentUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export async function requireUser(cap?: Capability): Promise<CurrentUser> {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (cap && !can(user.role, cap)) redirect("/dashboard");
  return user;
}
