import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { addConstraint, setConstraintActive } from "@/actions/work";
import { ActionButton, ActionForm, Field, FileField } from "@/components/form";
import { Empty, Expand, FileLink, Page, Row, Rows, Tag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Constraints" };

export default async function Constraints() {
  const user = await requireUser();
  const write = can(user.role, "constraints.write");
  const rows = await (await getDb()).select({ c: t.constraints, author: t.users.name }).from(t.constraints).leftJoin(t.users, eq(t.users.id, t.constraints.authorId)).orderBy(desc(t.constraints.active), desc(t.constraints.createdAt));
  return (
    <Page title="Constraints" intro="Rules the ministry has set for the laboratory.">
      {write && <Expand label="Add a constraint"><ActionForm action={addConstraint} submit="Add constraint"><Field label="Title" name="title" maxLength={160} required /><Field label="Details" name="body" as="textarea" rows={6} maxLength={4000} required /><Field label="Comply by" name="dueOn" type="date" /><FileField /></ActionForm></Expand>}
      {rows.length ? <Rows>{rows.map(({ c, author }) => (
        <Row key={c.id}><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0 flex-1 basis-64"><h2 className="font-semibold">{c.title}</h2><p className="text-sm text-soft">Set by {author ?? "a former member"} on {fmtDate(c.createdAt)}{c.dueOn && `, comply by ${fmtDate(c.dueOn)}`}</p><p className="mt-1 max-w-[70ch] whitespace-pre-line">{c.body}</p><FileLink id={c.fileId} /></div>
          <div className="flex flex-wrap items-start gap-2">{c.active ? <Tag tone="warn">In force</Tag> : <Tag>Lifted</Tag>}{write && <ActionButton action={setConstraintActive} values={{ constraintId: c.id, active: String(!c.active) }} label={c.active ? "Lift" : "Reinstate"} />}</div></div></Row>
      ))}</Rows> : <Empty>No constraints have been set.</Empty>}
    </Page>
  );
}
