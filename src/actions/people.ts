"use server";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { schema as t } from "@/db";
import { email, id, optionalId, password, Problem, run, text, type Result } from "@/lib/action";
import { audit } from "@/lib/notify";
import { assignableRoles, canEditPerson, roleLabel, ROLES } from "@/lib/roles";

const role = z.enum(ROLES, { error: "Choose a role." });

export async function createPerson(_: Result, form: FormData) {
  return run("people.manage", z.object({ name: text("a name", 80), email, role, teamId: optionalId, password }), form, async ({ db, user, input }) => {
    if (!assignableRoles(user.role).includes(input.role)) throw new Problem(`You can't create a ${roleLabel[input.role]} account.`);
    if (user.role === "team_manager") {
      if (!user.teamId) throw new Problem("You aren't in a team yet. Ask the director to add you to one.");
      input.teamId = user.teamId;
    }
    const [taken] = await db.select({ id: t.users.id }).from(t.users).where(eq(t.users.email, input.email));
    if (taken) throw new Problem("Someone already has an account with that email.");
    const { password: plain, ...values } = input;
    await db.insert(t.users).values({ ...values, passwordHash: await bcrypt.hash(plain, 12) });
    await audit(db, user.id, `Created ${roleLabel[input.role]} account for ${input.name}`);
    return `Account created for ${input.name}. Give them the password and ask them to change it.`;
  });
}

export async function updatePerson(_: Result, form: FormData) {
  return run("people.manage", z.object({ userId: id, role, teamId: optionalId, active: z.enum(["true", "false"]), password: z.literal("").or(password).optional() }), form, async ({ db, user, input }) => {
    const [target] = await db.select().from(t.users).where(eq(t.users.id, input.userId));
    if (!target || !canEditPerson(user, target)) throw new Problem("You can't change this account.");
    if (!assignableRoles(user.role).includes(input.role)) throw new Problem(`You can't give someone the ${roleLabel[input.role]} role.`);
    await db.update(t.users).set({
      role: input.role,
      teamId: user.role === "team_manager" ? target.teamId : input.teamId,
      active: input.active === "true",
      ...(input.password ? { passwordHash: await bcrypt.hash(input.password, 12) } : {}),
      sessionVersion: sql`${t.users.sessionVersion} + 1`,
    }).where(eq(t.users.id, target.id));
    await audit(db, user.id, `Updated ${target.name}: ${roleLabel[input.role]}, ${input.active === "true" ? "active" : "deactivated"}${input.password ? ", new password" : ""}`);
    return `${target.name} updated. They'll need to sign in again.`;
  });
}

export async function createTeam(_: Result, form: FormData) {
  return run("people.manage", z.object({ name: text("a team name", 80), description: z.string().trim().max(500).default("") }), form, async ({ db, user, input }) => {
    if (user.role === "team_manager") throw new Problem("Only the director or an administrator can add teams.");
    const added = await db.insert(t.teams).values(input).onConflictDoNothing().returning();
    if (!added.length) throw new Problem("A team with that name already exists.");
    return "Team added.";
  });
}
