import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { decideProposal, submitProposal } from "@/actions/work";
import { DecisionForm } from "@/components/decision-form";
import { ActionForm, Field, FileField } from "@/components/form";
import { Empty, Expand, FileLink, Page, Row, Rows, StatusTag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { proposalScope } from "@/lib/queries";
import { can } from "@/lib/roles";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Proposals" };

export default async function Proposals() {
  const user = await requireUser("proposals.view");
  const rows = await (await getDb()).select({ p: t.proposals, author: t.users.name, team: t.teams.name }).from(t.proposals).innerJoin(t.users, eq(t.users.id, t.proposals.authorId)).leftJoin(t.teams, eq(t.teams.id, t.proposals.teamId)).where(proposalScope(user)).orderBy(desc(t.proposals.createdAt)).limit(200);
  return (
    <Page photo="microscope" title="Proposals" intro="A team manager reviews each proposal, then the director decides. Approval creates the project.">
      {can(user.role, "proposals.submit") && <Expand label="New proposal"><ActionForm action={submitProposal} submit="Submit proposal"><Field label="Title" name="title" maxLength={160} required /><Field label="Abstract" name="abstract" as="textarea" rows={7} maxLength={4000} hint="What you'll do, why it matters and what you need." required /><FileField /></ActionForm></Expand>}
      {rows.length ? <Rows>{rows.map(({ p, author, team }) => {
        const manager = can(user.role, "proposals.endorse") && p.status === "submitted" && p.teamId === user.teamId;
        const director = can(user.role, "proposals.approve") && p.status === "endorsed";
        return (
          <Row key={p.id}><div className="grid gap-2">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl">{p.title}</h2><p className="text-[15px] text-soft">{author}, {team ?? "no team"}, {fmtDate(p.createdAt)}</p></div><StatusTag status={p.status} /></div>
            <p className="max-w-[70ch] whitespace-pre-line">{p.abstract}</p>
            {p.note && <p className="max-w-[70ch] rounded-lg bg-well px-4 py-3"><span className="font-semibold">Reviewer&rsquo;s note:</span> {p.note}</p>}
            <FileLink id={p.fileId} />
            {p.projectId && <Link href={`/projects/${p.projectId}`} className="link w-fit">Open the project</Link>}
            {(manager || director) && <DecisionForm action={decideProposal} proposalId={p.id} accept={manager ? { value: "endorsed", label: "Endorse" } : { value: "approved", label: "Approve" }} />}
          </div></Row>
        );
      })}</Rows> : <Empty>{can(user.role, "proposals.submit") ? "No proposals yet. Submit the first one above." : "No proposals yet."}</Empty>}
    </Page>
  );
}
