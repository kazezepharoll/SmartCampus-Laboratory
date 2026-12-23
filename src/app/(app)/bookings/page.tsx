import type { Metadata } from "next";
import { and, asc, desc, eq, gt, inArray, lte, or } from "drizzle-orm";
import { bookRoom, cancelBooking, decideBooking } from "@/actions/rooms";
import { ActionButton, ActionForm, Field, SelectField } from "@/components/form";
import { Empty, Expand, Page, Section, StatusTag, Table } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";
import { fmtDateTime, fmtTime } from "@/lib/site";

export const metadata: Metadata = { title: "Bookings" };

export default async function Bookings() {
  const user = await requireUser("bookings.create");
  const db = await getDb();
  const approve = can(user.role, "bookings.approve");
  const now = new Date();
  const base = () => db.select({ b: t.bookings, room: t.rooms.name, person: t.users.name }).from(t.bookings).innerJoin(t.rooms, eq(t.rooms.id, t.bookings.roomId)).innerJoin(t.users, eq(t.users.id, t.bookings.userId));
  const [rooms, upcoming, past] = await Promise.all([
    db.select().from(t.rooms).where(eq(t.rooms.open, true)).orderBy(asc(t.rooms.number)),
    // Everyone sees approved bookings, so they know when a room is taken. Requests stay private.
    base().where(and(gt(t.bookings.endsAt, now), approve ? inArray(t.bookings.status, ["pending", "approved"]) : or(eq(t.bookings.status, "approved"), eq(t.bookings.userId, user.id)))).orderBy(asc(t.bookings.startsAt)).limit(200),
    base().where(and(lte(t.bookings.endsAt, now), eq(t.bookings.userId, user.id))).orderBy(desc(t.bookings.startsAt)).limit(20),
  ]);
  const when = (b: typeof t.bookings.$inferSelect) => `${fmtDateTime(b.startsAt)} to ${fmtTime(b.endsAt)}`;
  return (
    <Page photo="chemistry" title="Bookings" intro={approve ? "Decide requests and book rooms directly." : "Ask for a room. The resource manager confirms each booking."}>
      {rooms.length === 0 ? <Empty>No rooms are open for booking right now.</Empty> : (
        <Expand label="Book a room">
          <ActionForm action={bookRoom} submit={approve ? "Book room" : "Request booking"}>
            <SelectField label="Room" name="roomId" required empty="Choose a room" options={rooms.map((r) => ({ value: r.id, label: `${r.name} (${r.number}, ${r.capacity} people)` }))} />
            <div className="grid gap-5 sm:grid-cols-2"><Field label="Starts" name="startsAt" type="datetime-local" required /><Field label="Ends" name="endsAt" type="datetime-local" required /></div>
            <Field label="Purpose" name="purpose" maxLength={200} required />
          </ActionForm>
        </Expand>
      )}
      <Section title="Upcoming">
        {upcoming.length ? (
          <Table head={["Room", "When", "Who and why", "Status", "Actions"]}>
            {upcoming.map(({ b, room, person }) => {
              const mine = b.userId === user.id;
              return (
                <tr key={b.id}>
                  <td className="font-semibold">{room}</td><td>{when(b)}</td><td>{mine || approve ? <>{person}<br /><span className="text-soft">{b.purpose}</span></> : "Booked"}</td><td><StatusTag status={b.status} /></td>
                  <td><div className="flex flex-wrap gap-2">
                    {approve && b.status === "pending" && <><ActionButton action={decideBooking} values={{ bookingId: b.id, decision: "approved" }} label="Approve" /><ActionButton action={decideBooking} values={{ bookingId: b.id, decision: "rejected" }} label="Reject" className="btn-danger" /></>}
                    {(mine || approve) && (b.status === "approved" || (mine && b.status === "pending")) && <ActionButton action={cancelBooking} values={{ bookingId: b.id }} label="Cancel" className="btn-danger" confirm="Cancel this booking?" />}
                  </div></td>
                </tr>
              );
            })}
          </Table>
        ) : <Empty>No upcoming bookings.</Empty>}
      </Section>
      {past.length > 0 && <Section title="Your past bookings"><Table head={["Room", "When", "Purpose", "Status"]}>{past.map(({ b, room }) => <tr key={b.id}><td>{room}</td><td>{when(b)}</td><td>{b.purpose}</td><td><StatusTag status={b.status} /></td></tr>)}</Table></Section>}
    </Page>
  );
}
