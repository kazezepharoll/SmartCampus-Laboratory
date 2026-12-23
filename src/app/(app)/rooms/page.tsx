import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { createRoom, decideRoomRequest, requestRoom, setRoomOpen } from "@/actions/rooms";
import { ActionButton, ActionForm, Field, SelectField } from "@/components/form";
import { Empty, Expand, Page, Row, Rows, Section, StatusTag, Table, Tag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { ROOM_TYPES } from "@/lib/rooms";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Rooms" };

export default async function Rooms() {
  const user = await requireUser("lab.view");
  const db = await getDb();
  const manage = can(user.role, "rooms.manage"), request = can(user.role, "rooms.request"), decide = can(user.role, "rooms.decide");
  const [rooms, labs, requests] = await Promise.all([
    db.select({ r: t.rooms, lab: t.labs.name }).from(t.rooms).leftJoin(t.labs, eq(t.labs.id, t.rooms.labId)).orderBy(asc(t.rooms.number)),
    db.select().from(t.labs).orderBy(asc(t.labs.name)),
    request || decide ? db.select({ q: t.roomRequests, person: t.users.name }).from(t.roomRequests).innerJoin(t.users, eq(t.users.id, t.roomRequests.requesterId)).where(decide || manage ? undefined : eq(t.roomRequests.requesterId, user.id)).orderBy(desc(t.roomRequests.createdAt)).limit(50) : [],
  ]);
  const types = ROOM_TYPES.map((x) => ({ value: x, label: x }));
  return (
    <Page photo="bench" title="Rooms">
      {(manage || request) && (
        <div className="flex flex-wrap items-start gap-4">
          {manage && <Expand label="Add a room"><ActionForm action={createRoom} submit="Add room"><div className="grid gap-5 sm:grid-cols-2"><Field label="Room number" name="number" placeholder="L107" maxLength={20} required /><Field label="Name" name="name" maxLength={60} required /><SelectField label="Type" name="type" options={types} /><Field label="Capacity" name="capacity" type="number" min={1} max={1000} required /><SelectField label="Laboratory" name="labId" empty="None" options={labs.map((l) => ({ value: l.id, label: l.name }))} /></div></ActionForm></Expand>}
          {request && <Expand label="Request a new room"><ActionForm action={requestRoom} submit="Send request"><Field label="Name" name="name" maxLength={60} required /><div className="grid gap-5 sm:grid-cols-2"><SelectField label="Type" name="type" options={types} /><Field label="Capacity" name="capacity" type="number" min={1} max={1000} required /></div><Field label="Why it's needed" name="reason" as="textarea" maxLength={1000} required /></ActionForm></Expand>}
        </div>
      )}
      {requests.length > 0 && (
        <Section title="Requests for new rooms"><Rows>{requests.map(({ q, person }) => (
          <Row key={q.id}><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0 flex-1 basis-64"><p className="font-semibold">{q.name}</p><p className="text-[15px] text-soft">{q.type} for {q.capacity}, requested by {person} on {fmtDate(q.createdAt)}</p><p className="mt-1 max-w-[70ch] whitespace-pre-line">{q.reason}</p></div>
            <div className="flex flex-wrap items-start gap-2">{decide && q.status === "pending" ? <><ActionButton action={decideRoomRequest} values={{ requestId: q.id, decision: "approved" }} label="Approve" /><ActionButton action={decideRoomRequest} values={{ requestId: q.id, decision: "rejected" }} label="Reject" className="btn-danger" /></> : <StatusTag status={q.status} />}</div></div></Row>
        ))}</Rows></Section>
      )}
      <Section title="All rooms">
        {rooms.length ? <Table head={["Room", "Laboratory", "Type", "Capacity", "Status", ...(manage ? ["Actions"] : [])]}>{rooms.map(({ r, lab }) => <tr key={r.id}><td><Link href={`/lab/${r.id}`} className="link">{r.name}</Link> <span className="text-soft">{r.number}</span></td><td>{lab ?? "None"}</td><td>{r.type}</td><td className="tabular-nums">{r.capacity}</td><td>{r.open ? <Tag tone="good">Open</Tag> : <Tag tone="bad">Closed</Tag>}</td>{manage && <td><ActionButton action={setRoomOpen} values={{ roomId: r.id, open: String(!r.open) }} label={r.open ? "Close" : "Reopen"} /></td>}</tr>)}</Table> : <Empty>No rooms yet.</Empty>}
      </Section>
    </Page>
  );
}
