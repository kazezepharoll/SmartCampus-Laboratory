import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, desc, eq, gt, inArray } from "drizzle-orm";
import { ArrowRight } from "lucide-react";
import { Chart } from "@/components/history";
import { LabOverview } from "@/components/live-lab";
import { Empty, Page, Progress, Row, Rows, Section, Sheet, StatusTag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { labPower, labSnapshot, proposalScope } from "@/lib/queries";
import { can } from "@/lib/roles";
import { fmtDateTime } from "@/lib/site";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const user = await requireUser();
  const db = await getDb();
  const lead = user.role === "director" || user.role === "vice_rector" || user.role === "ministerial_agent" ? undefined
    : user.teamId ? eq(t.projects.teamId, user.teamId) : eq(t.projects.leadId, user.id);
  const wide = can(user.role, "bookings.approve");
  const [snapshot, power, projects, bookings, tasks] = await Promise.all([
    labSnapshot(user),
    labPower(),
    db.select().from(t.projects).where(and(eq(t.projects.status, "active"), lead)).orderBy(desc(t.projects.createdAt)).limit(5),
    db.select({ booking: t.bookings, room: t.rooms.name, person: t.users.name }).from(t.bookings).innerJoin(t.rooms, eq(t.rooms.id, t.bookings.roomId)).innerJoin(t.users, eq(t.users.id, t.bookings.userId))
      .where(and(gt(t.bookings.endsAt, new Date()), inArray(t.bookings.status, ["pending", "approved"]), wide ? undefined : eq(t.bookings.userId, user.id))).orderBy(asc(t.bookings.startsAt)).limit(5),
    (async () => {
      const list: { label: string; n: number; href: string }[] = [];
      const add = async (label: [string, string], href: string, query: Promise<{ n: number }[]>) => { const [{ n }] = await query; if (n) list.push({ label: n === 1 ? label[0] : label[1], n, href }); };
      if (wide) await add(["booking to decide", "bookings to decide"], "/bookings", db.select({ n: count() }).from(t.bookings).where(and(eq(t.bookings.status, "pending"), gt(t.bookings.endsAt, new Date()))));
      if (can(user.role, "rooms.decide")) await add(["room request to decide", "room requests to decide"], "/rooms", db.select({ n: count() }).from(t.roomRequests).where(eq(t.roomRequests.status, "pending")));
      if (can(user.role, "proposals.endorse")) await add(["proposal to review", "proposals to review"], "/proposals", db.select({ n: count() }).from(t.proposals).where(and(eq(t.proposals.status, "submitted"), proposalScope(user))));
      if (can(user.role, "proposals.approve")) await add(["proposal to decide", "proposals to decide"], "/proposals", db.select({ n: count() }).from(t.proposals).where(eq(t.proposals.status, "endorsed")));
      if (can(user.role, "messages.view")) await add(["message to answer", "messages to answer"], "/messages", db.select({ n: count() }).from(t.messages).where(eq(t.messages.handled, false)));
      return list;
    })(),
  ]);
  const waiting = tasks.reduce((n, x) => n + x.n, 0);
  return (
    <Page hero title={`Welcome, ${user.name}`} intro={waiting ? `${waiting === 1 ? "One thing is" : `${waiting} things are`} waiting for you today.` : "You're up to date. Here is how the laboratory is doing."}
      action={<><Link href="/lab" className="btn-hero">Open the live lab</Link>{can(user.role, "bookings.create") && <Link href="/bookings" className="btn-hero">Book a room</Link>}</>}>
      {tasks.length > 0 && (
        <Section title="Waiting for you">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{tasks.map((x) => <li key={x.href}><Link href={x.href} className="panel flex items-center gap-4 p-4 hover:bg-well"><span className="inline-flex size-12 shrink-0 items-center justify-center rounded-lg bg-action text-xl font-semibold text-on-action tabular-nums">{x.n}</span><span className="flex-1 font-medium">{x.label}</span><ArrowRight size={20} aria-hidden className="text-soft" /></Link></li>)}</ul>
        </Section>
      )}
      <LabOverview initial={snapshot} control={can(user.role, "devices.control")} planOnly />
      {power.length > 1 && <Sheet><Chart type="power" title="Power used by the whole lab, last 24 hours" points={power} hours={24} /></Sheet>}
      <div className="grid gap-9 lg:grid-cols-2">
        {can(user.role, "bookings.create") && (
          <Section title={wide ? "Next bookings" : "Your next bookings"} aside={<Link href="/bookings" className="link">All bookings</Link>}>
            {bookings.length ? <Rows>{bookings.map(({ booking: b, room, person }) => <Row key={b.id}><div className="flex justify-between gap-3"><div><p className="font-semibold">{room}</p><p className="text-[15px] text-soft">{fmtDateTime(b.startsAt)}, {wide ? person : b.purpose}</p></div><div><StatusTag status={b.status} /></div></div></Row>)}</Rows> : <Empty>Nothing booked. <Link href="/bookings" className="link">Book a room</Link>.</Empty>}
          </Section>
        )}
        <Section title="Active projects" aside={<Link href="/projects" className="link">All projects</Link>}>
          {projects.length ? <Rows>{projects.map((p) => <Row key={p.id}><Link href={`/projects/${p.id}`} className="link">{p.title}</Link><div className="mt-2"><Progress value={p.progress} /></div></Row>)}</Rows> : <Empty>No active projects here yet.</Empty>}
        </Section>
      </div>
    </Page>
  );
}
