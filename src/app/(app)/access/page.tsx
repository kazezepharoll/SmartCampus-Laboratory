import type { Metadata } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { grantAccess, revokeAccess } from "@/actions/rooms";
import { ActionButton, ActionForm, SelectField } from "@/components/form";
import { Empty, Expand, Page, Section, Table } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/site";

export const metadata: Metadata = { title: "Access" };

export default async function Access() {
  await requireUser("access.manage");
  const db = await getDb();
  const [grants, people, rooms, log] = await Promise.all([
    db.select({ g: t.accessGrants, person: t.users.name, room: t.rooms.name }).from(t.accessGrants).innerJoin(t.users, eq(t.users.id, t.accessGrants.userId)).innerJoin(t.rooms, eq(t.rooms.id, t.accessGrants.roomId)).orderBy(asc(t.rooms.number)),
    db.select({ id: t.users.id, name: t.users.name }).from(t.users).where(eq(t.users.active, true)).orderBy(asc(t.users.name)),
    db.select().from(t.rooms).orderBy(asc(t.rooms.number)),
    db.select({ l: t.auditLog, person: t.users.name }).from(t.auditLog).leftJoin(t.users, eq(t.users.id, t.auditLog.userId)).orderBy(desc(t.auditLog.id)).limit(100),
  ]);
  return (
    <Page photo="network" title="Access" intro="Administrators and resource managers can unlock every door. Give anyone else access to single rooms here.">
      <Expand label="Give access"><ActionForm action={grantAccess} submit="Give access"><div className="grid gap-5 sm:grid-cols-2"><SelectField label="Person" name="userId" empty="Choose a person" required options={people.map((p) => ({ value: p.id, label: p.name }))} /><SelectField label="Room" name="roomId" empty="Choose a room" required options={rooms.map((r) => ({ value: r.id, label: `${r.name} (${r.number})` }))} /></div></ActionForm></Expand>
      <Section title="Room access">{grants.length ? <Table head={["Person", "Room", "Since", "Actions"]}>{grants.map(({ g, person, room }) => <tr key={g.id}><td>{person}</td><td>{room}</td><td>{fmtDateTime(g.createdAt)}</td><td><ActionButton action={revokeAccess} values={{ grantId: g.id }} label="Remove" className="btn-danger" confirm="Remove this access?" /></td></tr>)}</Table> : <Empty>Nobody has individual room access.</Empty>}</Section>
      <Section title="Activity log">{log.length ? <Table head={["When", "Who", "What"]}>{log.map(({ l, person }) => <tr key={l.id}><td className="whitespace-nowrap">{fmtDateTime(l.createdAt)}</td><td>{person ?? "System"}</td><td>{l.event}</td></tr>)}</Table> : <Empty>No activity yet.</Empty>}</Section>
    </Page>
  );
}
