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
    <>
      <section className="blueprint-grid on-blueprint text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-12 pb-10 sm:px-8 sm:pt-16">
          <div className="grid items-end gap-5 lg:grid-cols-[3fr_2fr]">
            <h1 className="text-[clamp(2.1rem,5.2vw,3.9rem)] leading-[1.04]" style={{ fontStretch: "122%", fontWeight: 700 }}>The university laboratory that tells you how it&rsquo;s doing</h1>
            <p className="max-w-[52ch] text-lg text-[#dbe6ff]">Check conditions in every room, book a space, and follow a project from proposal to product at {site.institution}.</p>
          </div>
          <DemoPlan />
        </div>
      </section>
      {labs.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8">
          <h2 className="text-2xl">Laboratories</h2>
          <dl className="mt-5 border-t border-ink">
            {labs.map((lab) => (
              <div key={lab.id} className="grid gap-x-8 gap-y-1 border-b border-line py-5 sm:grid-cols-[14rem_1fr_6rem]">
                <dt className="text-lg font-semibold">{lab.name}</dt>
                <dd className="max-w-[62ch] text-soft">{lab.description}</dd>
                <dd className="text-soft sm:text-right">{lab.rooms} {lab.rooms === 1 ? "room" : "rooms"}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8">Need an account or want to visit? <Link href="/contact" className="link">Contact the lab</Link>.</p>
        </section>
      )}
    </>
  );
}
