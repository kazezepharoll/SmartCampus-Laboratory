"use server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { schema as t, type DB } from "@/db";
import { attachment, id, optionalDate, optionalId, Problem, run, saveFile, text, type Result } from "@/lib/action";
import type { CurrentUser } from "@/lib/auth";
import { audit, notifyRoles, notifyUsers } from "@/lib/notify";
import { can, canEditProject, rolesWith } from "@/lib/roles";

const project = { title: text("a title"), summary: text("a summary", 2000), labId: optionalId, dueOn: optionalDate };

export async function createProject(_: Result, form: FormData) {
  return run("projects.manage", z.object({ ...project, teamId: optionalId, leadId: optionalId }), form, async ({ db, user, input }) => {
    // Team managers create projects for their own team only.
    if (user.role === "team_manager") {
      if (!user.teamId) throw new Problem("You aren't in a team yet. Ask the director to add you to one.");
      input.teamId = user.teamId;
    }
    if (input.leadId) {
      const [lead] = await db.select().from(t.users).where(eq(t.users.id, input.leadId));
      if (!lead || (user.role === "team_manager" && lead.teamId !== user.teamId)) throw new Problem("Choose a lead from your team.");
    }
    const [row] = await db.insert(t.projects).values(input).returning();
    await notifyUsers(db, [input.leadId], `You're leading a new project: ${input.title}`, `/projects/${row.id}`);
    return "Project created.";
  });
}

export async function updateProject(_: Result, form: FormData) {
  return run(null, z.object({ projectId: id, ...project, status: z.enum(["active", "paused", "completed"]), progress: z.coerce.number().int().min(0).max(100) }), form, async ({ db, user, input }) => {
    const { projectId, ...values } = input;
    const [row] = await db.select().from(t.projects).where(eq(t.projects.id, projectId));
    if (!row || !canEditProject(user, row)) throw new Problem("You can't edit this project.");
    if (values.status === "completed") values.progress = 100;
    await db.update(t.projects).set(values).where(eq(t.projects.id, projectId));
    return "Project saved.";
  });
}

export async function deleteProject(_: Result, form: FormData) {
  return run("projects.manage", z.object({ projectId: id }), form, async ({ db, user, input }) => {
    const [row] = await db.select().from(t.projects).where(eq(t.projects.id, input.projectId));
    if (!row || !canEditProject(user, row)) throw new Problem("You can't delete this project.");
    await db.delete(t.projects).where(eq(t.projects.id, row.id));
    await audit(db, user.id, `Deleted project "${row.title}"`);
    return "Project deleted.";
  });
}

export async function submitProposal(_: Result, form: FormData) {
  return run("proposals.submit", z.object({ title: text("a title"), abstract: text("an abstract", 4000), file: attachment }), form, async ({ db, user, input }) => {
    if (!user.teamId) throw new Problem("You aren't in a team yet. Ask your team manager to add you, then submit.");
    const fileId = await saveFile(db, input.file, user.id);
    // A manager's own proposal has nobody in the team to endorse it, so it goes straight to the director.
    const own = can(user.role, "proposals.endorse");
    await db.insert(t.proposals).values({ title: input.title, abstract: input.abstract, authorId: user.id, teamId: user.teamId, fileId, status: own ? "endorsed" : "submitted" });
    if (own) await notifyRoles(db, rolesWith("proposals.approve"), `Proposal to decide: ${input.title}`, "/proposals");
    else await notifyRoles(db, ["team_manager"], `${user.name} submitted a proposal: ${input.title}`, "/proposals", undefined, user.teamId);
    return own ? "Proposal sent to the director." : "Proposal sent to your team manager.";
  });
}

export async function decideProposal(_: Result, form: FormData) {
  return run("proposals.view", z.object({ proposalId: id, decision: z.enum(["endorsed", "approved", "rejected"]), note: z.string().trim().max(1000, "Keep the note under 1000 characters.").default("") }), form, async ({ db, user, input }) => {
    const [row] = await db.select().from(t.proposals).where(eq(t.proposals.id, input.proposalId));
    if (!row) throw new Problem("That proposal no longer exists.");
    const manager = can(user.role, "proposals.endorse") && user.teamId !== null && row.teamId === user.teamId && row.status === "submitted" && input.decision !== "approved";
    const director = can(user.role, "proposals.approve") && row.status === "endorsed" && input.decision !== "endorsed";
    if (!manager && !director) throw new Problem("This proposal isn't waiting for your decision.");
    if (input.decision === "rejected" && !input.note) throw new Problem("Add a note so the author knows why.");

    await db.transaction(async (tx) => {
      const [updated] = await tx.update(t.proposals).set({ status: input.decision, note: input.note }).where(and(eq(t.proposals.id, row.id), eq(t.proposals.status, row.status))).returning();
      if (!updated) throw new Problem("Someone already decided this proposal.");
      if (input.decision === "approved") {
        const [created] = await tx.insert(t.projects).values({ title: row.title, summary: row.abstract, teamId: row.teamId, leadId: row.authorId }).returning();
        await tx.update(t.proposals).set({ projectId: created.id }).where(eq(t.proposals.id, row.id));
      }
    });
    await notifyUsers(db, [row.authorId], `Your proposal "${row.title}" was ${input.decision}`, "/proposals");
    if (input.decision === "endorsed") await notifyRoles(db, rolesWith("proposals.approve"), `Proposal to decide: ${row.title}`, "/proposals");
    await audit(db, user.id, `Proposal "${row.title}" ${input.decision}`);
    return input.decision === "approved" ? "Proposal approved and project created." : `Proposal ${input.decision}.`;
  });
}

const canEditProduct = (user: CurrentUser, ownerId: number | null) => user.role === "director" || ownerId === user.id;

export async function createProduct(_: Result, form: FormData) {
  return run("products.write", z.object({ name: text("a name", 100), description: text("a description", 2000), projectId: optionalId, file: attachment }), form, async ({ db, user, input }) => {
    const { file, ...values } = input;
    await db.insert(t.products).values({ ...values, ownerId: user.id, fileId: await saveFile(db, file, user.id) });
    return "Product added.";
  });
}

export async function setProductStatus(_: Result, form: FormData) {
  return run("products.write", z.object({ productId: id, status: z.enum(["prototype", "available", "retired", "delete"]) }), form, async ({ db, user, input }) => {
    const [row] = await db.select().from(t.products).where(eq(t.products.id, input.productId));
    if (!row || !canEditProduct(user, row.ownerId)) throw new Problem("You can only change products you added.");
    if (input.status === "delete") {
      await db.delete(t.products).where(eq(t.products.id, row.id));
      return "Product deleted.";
    }
    await db.update(t.products).set({ status: input.status }).where(eq(t.products.id, row.id));
    return "Product updated.";
  });
}

export async function createPost(_: Result, form: FormData) {
  return run("posts.write", z.object({ kind: z.enum(["news", "publication"]), title: text("a title"), body: text("some text", 10000), publish: z.string().optional(), file: attachment }), form, async ({ db, user, input }) => {
    const published = input.publish === "on";
    await db.insert(t.posts).values({ kind: input.kind, title: input.title, body: input.body, authorId: user.id, published, fileId: await saveFile(db, input.file, user.id) });
    return published ? "Published." : "Draft saved.";
  });
}

export async function changePost(_: Result, form: FormData) {
  return run("posts.write", z.object({ postId: id, change: z.enum(["publish", "unpublish", "delete"]) }), form, async ({ db, input }) => {
    if (input.change === "delete") {
      await db.delete(t.posts).where(eq(t.posts.id, input.postId));
      return "Post deleted.";
    }
    await db.update(t.posts).set({ published: input.change === "publish" }).where(eq(t.posts.id, input.postId));
    return input.change === "publish" ? "Published." : "Moved back to drafts.";
  });
}

export async function createReport(_: Result, form: FormData) {
  return run("reports.write", z.object({ title: text("a title"), body: text("the report text", 20000), projectId: optionalId, file: attachment }), form, async ({ db, user, input }) => {
    const { file, ...values } = input;
    await db.insert(t.reports).values({ ...values, authorId: user.id, teamId: user.teamId, fileId: await saveFile(db, file, user.id) });
    await notifyRoles(db, ["director"], `New report: ${input.title}`, "/reports", user.id);
    return "Report submitted.";
  });
}

export async function addConstraint(_: Result, form: FormData) {
  return run("constraints.write", z.object({ title: text("a title"), body: text("the details", 4000), dueOn: optionalDate, file: attachment }), form, async ({ db, user, input }) => {
    const { file, ...values } = input;
    await db.insert(t.constraints).values({ ...values, authorId: user.id, fileId: await saveFile(db, file, user.id) });
    await notifyRoles(db, ["director", "vice_rector", "administrator", "team_manager", "resource_manager"], `New constraint: ${input.title}`, "/constraints");
    return "Constraint added. The lab's managers have been notified.";
  });
}

export async function setConstraintActive(_: Result, form: FormData) {
  return run("constraints.write", z.object({ constraintId: id, active: z.enum(["true", "false"]) }), form, async ({ db, input }) => {
    await db.update(t.constraints).set({ active: input.active === "true" }).where(eq(t.constraints.id, input.constraintId));
    return input.active === "true" ? "Constraint is active again." : "Constraint lifted.";
  });
}

export async function markNotificationsRead() {
  return run(null, z.object({}), new FormData(), async ({ db, user }: { db: DB; user: CurrentUser }) => {
    await db.update(t.notifications).set({ read: true }).where(eq(t.notifications.userId, user.id));
    return "All marked as read.";
  });
}

export async function markMessageHandled(_: Result, form: FormData) {
  return run("messages.view", z.object({ messageId: id }), form, async ({ db, input }) => {
    await db.update(t.messages).set({ handled: true }).where(eq(t.messages.id, input.messageId));
    return "Marked as handled.";
  });
}
