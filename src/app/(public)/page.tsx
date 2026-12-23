import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { asc, count, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { PhotoBand, photoFor, photos } from "@/components/photo";
import { DemoPlan } from "@/components/demo-plan";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: `${site.name}, ${site.institution}` } };

export default async function Home() {
  const db = await getDb();
  const labs = await db.select({ id: t.labs.id, name: t.labs.name, description: t.labs.description, rooms: count(t.rooms.id) }).from(t.labs).leftJoin(t.rooms, eq(t.rooms.labId, t.labs.id)).groupBy(t.labs.id).orderBy(asc(t.labs.id));
  return (
    <>
      <PhotoBand photo="towers" priority className="grid min-h-[min(100svh,56rem)] place-items-center">
        <div className="max-w-4xl px-4 pt-[calc(var(--head)+1rem)] pb-16 text-center sm:px-8">
          <h1 className="text-[clamp(2.3rem,6.2vw,4.5rem)] leading-[1.12]">{site.headline}</h1>
          <p className="mx-auto mt-5 max-w-[58ch] text-lg text-[#e6e9fc]">A connected laboratory where students learn by doing, especially the Internet of Things. See every room live, book a space and follow the research.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-4"><Link href="/login" className="btn-hero !border-[#0b7a23] !bg-[#0b7a23] hover:!bg-[#0a6a1e]">Sign in to the lab</Link><Link href="#laboratories" className="btn-hero">See the laboratories</Link></div>
        </div>
      </PhotoBand>

      {labs.length > 0 && (
        <section id="laboratories" className="mx-auto w-full max-w-6xl scroll-mt-6 px-4 pt-20 sm:px-8">
          <div className="mx-auto max-w-2xl text-center"><h2 className="text-[clamp(1.8rem,3.6vw,2.4rem)]">Available laboratories</h2><p className="mt-3 text-soft">Each one is open to students and researchers with an account.</p></div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {labs.map((lab) => (
              <li key={lab.id} className="lab-card flex flex-col overflow-hidden rounded-xl bg-card text-white">
                <div className="overflow-hidden"><Image src={photos[photoFor(lab.name, lab.id)]} alt="" placeholder="blur" sizes="(min-width: 1024px) 17rem, (min-width: 640px) 50vw, 100vw" className="lab-photo aspect-[4/3] w-full object-cover" /></div>
                <div className="flex flex-1 flex-col p-5"><h3 className="text-xl">{lab.name}</h3><p className="mt-2 flex-1 text-[15px] leading-relaxed text-[#cdd3f7]">{lab.description}</p><p className="mt-4 font-medium text-bright">{lab.rooms} {lab.rooms === 1 ? "room" : "rooms"}</p></div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center"><h2 className="text-[clamp(1.8rem,3.6vw,2.4rem)]">The lab at a glance</h2><p className="mt-3 text-soft">Members see temperature, air quality and how busy each room is, updated every few seconds.</p></div>
        <DemoPlan />
      </section>

      <PhotoBand photo="scientists" tint="from-[#0a1040]/80 to-[#04091e]/85">
        <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-8"><h2 className="text-[clamp(1.8rem,3.6vw,2.6rem)]">From proposal to product</h2><p className="mx-auto mt-4 max-w-[56ch] text-lg text-[#e6e9fc]">Researchers submit a proposal, the director approves it, and the project keeps its reports and products in one place.</p><Link href="/contact" className="btn-hero mt-8">Contact the lab</Link></div>
      </PhotoBand>
    </>
  );
}
