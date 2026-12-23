import type { Metadata } from "next";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { DemoPlan } from "@/components/demo-plan";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: `${site.name}, ${site.institution}` } };

export default async function Home() {
  const db = await getDb();
  const labs = await db.select({ id: t.labs.id, name: t.labs.name, description: t.labs.description, rooms: count(t.rooms.id) }).from(t.labs).leftJoin(t.rooms, eq(t.rooms.labId, t.labs.id)).groupBy(t.labs.id).orderBy(asc(t.labs.id));
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-8">
      <section className="pt-12 sm:pt-20">
        <h1 className="text-[clamp(2.6rem,7.2vw,5.25rem)] leading-[1.02] !tracking-[-0.04em]">See every room.<br />Book the one you need.</h1>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
          <p className="max-w-[46ch] text-lg text-soft">{site.name} shows live conditions in the laboratories of {site.institution}, and keeps bookings and research projects in one place.</p>
          <Link href="/login" className="btn !min-h-13 !px-7 text-lg">Sign in</Link>
        </div>
        <div className="mt-10"><DemoPlan /></div>
      </section>
      <section className="grid gap-4 pt-20 lg:grid-cols-3">
        <div className="rounded-3xl bg-air p-7"><h2 className="text-2xl">Know before you go</h2><p className="mt-3">Temperature, air quality and how busy each room is, updated every few seconds.</p></div>
        <div className="rounded-3xl bg-power p-7"><h2 className="text-2xl">Waste less power</h2><p className="mt-3">Lights and cooling can switch themselves off when a room is empty.</p></div>
        <div className="rounded-3xl bg-people p-7"><h2 className="text-2xl">Follow the research</h2><p className="mt-3">A proposal gets reviewed, becomes a project, and its products and reports stay with it.</p></div>
      </section>
      {labs.length > 0 && (
        <section className="grid gap-6 pt-20 pb-12 lg:grid-cols-[1fr_2fr]">
          <div><h2 className="text-3xl">Laboratories</h2><p className="mt-3 text-soft">Need an account or want to visit? <Link href="/contact" className="link">Contact the lab</Link>.</p></div>
          <dl className="panel divide-y divide-line px-6 sm:px-8">
            {labs.map((lab) => (
              <div key={lab.id} className="py-6">
                <dt className="flex items-baseline justify-between gap-4 text-xl font-semibold tracking-tight">{lab.name}<span className="text-[15px] font-normal tracking-normal text-soft">{lab.rooms} {lab.rooms === 1 ? "room" : "rooms"}</span></dt>
                <dd className="mt-1 text-soft">{lab.description}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
