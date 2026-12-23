"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getDb, schema as t } from "@/db";
import { email, password, Problem, run, text, type Result } from "@/lib/action";
import { endSession, startSession } from "@/lib/auth";
import { audit, notifyRoles } from "@/lib/notify";

const WINDOW = 10 * 60_000;
const failures = new Map<string, { count: number; since: number }>();
/** Compared against when the account doesn't exist, so timing doesn't reveal which emails do. */
const decoy = bcrypt.hashSync("no such account", 10);

export async function login(_: Result, form: FormData): Promise<Result> {
  const parsed = z.object({ email, password: z.string().min(1).max(200) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Enter your email and password." };
  const key = parsed.data.email;
  const now = Date.now();
  const entry = failures.get(key);
  if (entry && now - entry.since > WINDOW) failures.delete(key);
  if ((failures.get(key)?.count ?? 0) >= 8) return { error: "Too many attempts for this account. Wait 10 minutes and try again." };

  const db = await getDb();
  const [user] = await db.select().from(t.users).where(eq(t.users.email, key));
  const matches = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? decoy);
  if (!user || !matches || !user.active) {
    if (failures.size > 5000) failures.clear();
    const current = failures.get(key) ?? { count: 0, since: now };
    failures.set(key, { ...current, count: current.count + 1 });
    if (user) await audit(db, user.id, "Failed sign-in");
    return { error: "That email and password don't match an active account." };
  }
  failures.delete(key);
  await startSession(user.id, user.sessionVersion);
  await audit(db, user.id, "Signed in");
  redirect("/dashboard");
}

export async function logout() {
  await endSession();
  redirect("/");
}

export async function updateProfile(_: Result, form: FormData) {
  return run(null, z.object({ name: text("your name", 80), phone: z.string().trim().max(30, "Keep the phone number under 30 characters.") }), form, async ({ db, user, input }) => {
    await db.update(t.users).set(input).where(eq(t.users.id, user.id));
    return "Profile saved.";
  });
}

export async function changePassword(_: Result, form: FormData) {
  return run(null, z.object({ current: z.string().min(1, "Enter your current password."), next: password }), form, async ({ db, user, input }) => {
    const [row] = await db.select().from(t.users).where(eq(t.users.id, user.id));
    if (!(await bcrypt.compare(input.current, row.passwordHash))) throw new Problem("Your current password is not correct.");
    const version = row.sessionVersion + 1;
    await db.update(t.users).set({ passwordHash: await bcrypt.hash(input.next, 12), sessionVersion: version }).where(eq(t.users.id, user.id));
    await startSession(user.id, version);
    await audit(db, user.id, "Changed their password");
    return "Password changed. Other devices have been signed out.";
  });
}

let sent: number[] = [];
export async function sendMessage(_: Result, form: FormData): Promise<Result> {
  const parsed = z.object({ name: text("your name", 80), email, body: text("a message", 2000), website: z.string().optional() }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { website, ...message } = parsed.data;
  if (website) return { ok: "Message sent." }; // hidden field, only bots fill it in
  sent = sent.filter((at) => Date.now() - at < 3600_000);
  if (sent.length >= 30) return { error: "We're receiving a lot of messages. Try again in an hour." };
  sent.push(Date.now());
  const db = await getDb();
  await db.insert(t.messages).values(message);
  await notifyRoles(db, ["administrator"], `New message from ${message.name}`, "/messages");
  return { ok: "Message sent. We'll reply to the email address you gave." };
}
