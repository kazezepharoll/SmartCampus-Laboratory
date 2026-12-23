import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { markNotificationsRead } from "@/actions/work";
import { ActionButton } from "@/components/form";
import { Empty, Page, Row, Rows } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/site";

export const metadata: Metadata = { title: "Notifications" };

export default async function Notifications() {
  const user = await requireUser();
  const rows = await (await getDb()).select().from(t.notifications).where(eq(t.notifications.userId, user.id)).orderBy(desc(t.notifications.id)).limit(100);
  return (
    <Page title="Notifications">
      {rows.some((n) => !n.read) && <div><ActionButton action={markNotificationsRead} values={{}} label="Mark all as read" /></div>}
      {rows.length ? <Rows>{rows.map((n) => <Row key={n.id}><div className="flex gap-3"><span className={`mt-2 size-2.5 shrink-0 rounded-full ${n.read ? "" : "bg-action"}`} aria-hidden /><div><Link href={n.href} className={`link ${n.read ? "" : "!font-bold"}`}>{n.title}</Link>{!n.read && <span className="sr-only"> (unread)</span>}<p className="text-[15px] text-soft">{fmtDateTime(n.createdAt)}</p></div></div></Row>)}</Rows> : <Empty>No notifications yet. Decisions, alerts and requests will show up here.</Empty>}
    </Page>
  );
}
