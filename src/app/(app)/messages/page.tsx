import type { Metadata } from "next";
import { asc, desc } from "drizzle-orm";
import { markMessageHandled } from "@/actions/work";
import { ActionButton } from "@/components/form";
import { Empty, Page, Row, Rows, Tag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/site";

export const metadata: Metadata = { title: "Messages" };

export default async function Messages() {
  await requireUser("messages.view");
  const rows = await (await getDb()).select().from(t.messages).orderBy(asc(t.messages.handled), desc(t.messages.createdAt)).limit(200);
  return (
    <Page title="Messages" intro="Sent from the public contact page.">
      {rows.length ? <Rows>{rows.map((m) => <Row key={m.id}><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0 flex-1 basis-64"><p className="font-semibold">{m.name}</p><p className="text-[15px] text-soft"><a className="link" href={`mailto:${m.email}`}>{m.email}</a>, {fmtDateTime(m.createdAt)}</p><p className="mt-1 max-w-[70ch] break-words whitespace-pre-line">{m.body}</p></div><div>{m.handled ? <Tag>Handled</Tag> : <ActionButton action={markMessageHandled} values={{ messageId: m.id }} label="Mark as handled" />}</div></div></Row>)}</Rows> : <Empty>No messages yet.</Empty>}
    </Page>
  );
}
