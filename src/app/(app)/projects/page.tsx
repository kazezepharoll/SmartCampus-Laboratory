import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq } from "drizzle-orm";
import { createProject } from "@/actions/work";
import { ActionForm, Field, SelectField } from "@/components/form";
import { Empty, Expand, Page, Progress, StatusTag, Table } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Projects" };

export default async function Projects() {
  const user = await requireUser();
  const db = await getDb();
  const create = can(user.role, "projects.manage");
  const manager = user.role === "team_manager";
  const [rows, labs, teams, people] = await Promise.all([
    db.select({ p: t.projects, team: t.teams.name, lead: t.users.name }).from(t.projects).leftJoin(t.teams, eq(t.teams.id, t.projects.teamId)).leftJoin(t.users, eq(t.users.id, t.projects.leadId)).orderBy(asc(t.projects.status), desc(t.projects.createdAt)),
    db.select().from(t.labs).orderBy(asc(t.labs.name)),
    db.select().from(t.teams).orderBy(asc(t.teams.name)),
    create ? db.select({ id: t.users.id, name: t.users.name }).from(t.users).where(and(eq(t.users.active, true), manager ? eq(t.users.teamId, user.teamId ?? 0) : undefined)).orderBy(asc(t.users.name)) : [],
  ]);
  return (
    <Page photo="scientists" title="Projects" intro="An approved proposal becomes a project automatically.">
      {create && (
        <Expand label="New project"><ActionForm action={createProject} submit="Create project">
          <Field label="Title" name="title" maxLength={160} required /><Field label="Summary" name="summary" as="textarea" maxLength={2000} required />
          <div className="grid gap-5 sm:grid-cols-2">
            {!manager && <SelectField label="Team" name="teamId" empty="No team" options={teams.map((x) => ({ value: x.id, label: x.name }))} />}
            <SelectField label="Lead" name="leadId" empty="No lead yet" options={people.map((x) => ({ value: x.id, label: x.name }))} />
            <SelectField label="Laboratory" name="labId" empty="None" options={labs.map((x) => ({ value: x.id, label: x.name }))} /><Field label="Due" name="dueOn" type="date" />
          </div>
        </ActionForm></Expand>
      )}
      {rows.length ? <Table head={["Project", "Team", "Lead", "Status", "Progress", "Due"]}>{rows.map(({ p, team, lead }) => <tr key={p.id}><td className="max-w-72"><Link href={`/projects/${p.id}`} className="link">{p.title}</Link></td><td>{team ?? "None"}</td><td>{lead ?? "None"}</td><td><StatusTag status={p.status} /></td><td className="min-w-40"><Progress value={p.progress} /></td><td className="whitespace-nowrap">{p.dueOn ? fmtDate(p.dueOn) : "Not set"}</td></tr>)}</Table> : <Empty>No projects yet. Approve a proposal to start one.</Empty>}
    </Page>
  );
}
