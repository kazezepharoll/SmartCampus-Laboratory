import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { createReport } from "@/actions/work";
import { ActionForm, Field, FileField, SelectField } from "@/components/form";
import { Empty, Expand, FileLink, Page, Row, Rows } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { reportScope } from "@/lib/queries";
import { can } from "@/lib/roles";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Reports" };

export default async function Reports() {
  const user = await requireUser();
  const db = await getDb();
  const write = can(user.role, "reports.write");
  const [rows, projects] = await Promise.all([
    db.select({ r: t.reports, author: t.users.name, project: t.projects.title }).from(t.reports).leftJoin(t.users, eq(t.users.id, t.reports.authorId)).leftJoin(t.projects, eq(t.projects.id, t.reports.projectId)).where(reportScope(user)).orderBy(desc(t.reports.createdAt)).limit(200),
    write ? db.select().from(t.projects).orderBy(asc(t.projects.title)) : [],
  ]);
  return (
    <Page photo="microscope" title="Reports" intro={can(user.role, "reports.all") ? "Every report from the lab's teams." : user.role === "team_manager" ? "Your reports and your team's." : "Your reports. Your team manager and the lab's leadership can read them too."}>
      {write && <Expand label="Write a report"><ActionForm action={createReport} submit="Submit report"><Field label="Title" name="title" maxLength={160} required /><SelectField label="Project" name="projectId" empty="No project" options={projects.map((p) => ({ value: p.id, label: p.title }))} /><Field label="Report" name="body" as="textarea" rows={9} maxLength={20000} required /><FileField /></ActionForm></Expand>}
      {rows.length ? <Rows>{rows.map(({ r, author, project }) => <Row key={r.id}><h2 className="text-lg">{r.title}</h2><p className="text-[15px] text-soft">{author ?? "Former member"}, {fmtDate(r.createdAt)}{project && <>, <Link href={`/projects/${r.projectId}`} className="link">{project}</Link></>}</p><p className="mt-2 max-w-[70ch] whitespace-pre-line">{r.body}</p><FileLink id={r.fileId} /></Row>)}</Rows> : <Empty>No reports yet.</Empty>}
    </Page>
  );
}
