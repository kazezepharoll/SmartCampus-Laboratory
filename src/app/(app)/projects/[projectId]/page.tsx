import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq } from "drizzle-orm";
import { deleteProject, updateProject } from "@/actions/work";
import { ActionButton, ActionForm, Field, SelectField } from "@/components/form";
import { Empty, Page, Progress, Row, Rows, Section, Sheet, StatusTag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { reportScope } from "@/lib/queries";
import { can, canEditProject } from "@/lib/roles";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const user = await requireUser();
  const id = Number((await params).projectId);
  if (!Number.isInteger(id) || id > 2147483647) notFound();
  const db = await getDb();
  const [row] = await db.select({ p: t.projects, team: t.teams.name, lead: t.users.name, lab: t.labs.name }).from(t.projects).leftJoin(t.teams, eq(t.teams.id, t.projects.teamId)).leftJoin(t.users, eq(t.users.id, t.projects.leadId)).leftJoin(t.labs, eq(t.labs.id, t.projects.labId)).where(eq(t.projects.id, id));
  if (!row) notFound();
  const { p } = row;
  const [products, reports, labs] = await Promise.all([
    db.select().from(t.products).where(eq(t.products.projectId, id)),
    db.select().from(t.reports).where(and(eq(t.reports.projectId, id), reportScope(user))).orderBy(desc(t.reports.createdAt)),
    db.select().from(t.labs).orderBy(asc(t.labs.name)),
  ]);
  const edit = canEditProject(user, p);
  // Campus-local date for the date input.
  const due = p.dueOn ? new Date(p.dueOn.getTime() + 2 * 3600_000).toISOString().slice(0, 10) : "";
  return (
    <Page photo="scientists" title={p.title} back={{ href: "/projects", label: "Projects" }}>
      <div className="grid gap-8 lg:grid-cols-[3fr_2fr]">
        <p className="max-w-[68ch] text-lg whitespace-pre-line">{p.summary}</p>
        <Sheet className="p-6"><dl className="grid grid-cols-[7rem_1fr] gap-y-2.5 [&_dt]:text-soft"><dt>Status</dt><dd><StatusTag status={p.status} /></dd><dt>Team</dt><dd>{row.team ?? "None"}</dd><dt>Lead</dt><dd>{row.lead ?? "None"}</dd><dt>Laboratory</dt><dd>{row.lab ?? "None"}</dd><dt>Due</dt><dd>{p.dueOn ? fmtDate(p.dueOn) : "Not set"}</dd><dt>Progress</dt><dd><Progress value={p.progress} /></dd></dl></Sheet>
      </div>
      <Section title="Products">{products.length ? <Rows>{products.map((x) => <Row key={x.id}><div className="flex justify-between gap-3"><div><p className="font-semibold">{x.name}</p><p className="text-soft">{x.description}</p></div><div><StatusTag status={x.status} /></div></div></Row>)}</Rows> : <Empty>No products yet. Add one under <Link className="link" href="/products">Products</Link>.</Empty>}</Section>
      <Section title="Reports">{reports.length ? <Rows>{reports.map((x) => <Row key={x.id}><p className="font-semibold">{x.title}</p><p className="text-[15px] text-soft">{fmtDate(x.createdAt)}</p><p className="mt-1 max-w-[70ch] whitespace-pre-line">{x.body}</p></Row>)}</Rows> : <Empty>No reports you can read yet.</Empty>}</Section>
      {edit && (
        <Section title="Edit project"><Sheet className="max-w-3xl p-6 sm:p-8"><ActionForm action={updateProject} submit="Save project" keep>
          <input type="hidden" name="projectId" value={p.id} />
          <Field label="Title" name="title" defaultValue={p.title} required /><Field label="Summary" name="summary" as="textarea" defaultValue={p.summary} required />
          <div className="grid gap-5 sm:grid-cols-2"><SelectField label="Status" name="status" defaultValue={p.status} options={[{ value: "active", label: "Active" }, { value: "paused", label: "Paused" }, { value: "completed", label: "Completed" }]} /><Field label="Progress (%)" name="progress" type="number" min={0} max={100} defaultValue={p.progress} required /><SelectField label="Laboratory" name="labId" empty="None" defaultValue={p.labId ?? ""} options={labs.map((x) => ({ value: x.id, label: x.name }))} /><Field label="Due" name="dueOn" type="date" defaultValue={due} /></div>
        </ActionForm></Sheet>
          {can(user.role, "projects.manage") && <div className="mt-4"><ActionButton action={deleteProject} values={{ projectId: p.id }} label="Delete project" className="btn-danger" confirm="Reports and products are kept. Delete the project?" /></div>}
        </Section>
      )}
    </Page>
  );
}
