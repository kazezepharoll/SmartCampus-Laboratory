import { ArrowLeft, Paperclip } from "lucide-react";
import Link from "next/link";
import { PhotoBand, type PhotoName } from "./photo";
export { Expand } from "./dialog";

type PageProps = { title: string; intro?: string; back?: { href: string; label: string }; photo?: PhotoName; /** Tall and centered, for the first page people see. */ hero?: boolean; action?: React.ReactNode; children: React.ReactNode };
export function Page({ title, intro, back, photo = "towers", hero = false, action, children }: PageProps) {
  return (
    <>
      <PhotoBand photo={photo} priority>
        <div className={`mx-auto w-full max-w-6xl px-4 pt-[calc(var(--head,0px)+2.25rem)] sm:px-8 ${hero ? "pb-14 text-center sm:pt-[calc(var(--head,0px)+4rem)] sm:pb-20" : "pb-9 lg:pr-36"}`}>
          {back && <Link href={back.href} className="mb-2 inline-flex min-h-9 items-center gap-1.5 font-medium text-lavender hover:text-white"><ArrowLeft size={18} aria-hidden />{back.label}</Link>}
          <h1 className={hero ? "text-[clamp(2rem,5vw,3.4rem)] leading-tight" : "text-[clamp(1.8rem,3.6vw,2.4rem)] leading-tight"}>{title}</h1>
          {intro && <p className={`mt-2 max-w-[64ch] text-[#dfe3fb] ${hero ? "mx-auto text-lg" : ""}`}>{intro}</p>}
          {action && <div className={`mt-7 flex flex-wrap gap-3 ${hero ? "justify-center" : ""}`}>{action}</div>}
        </div>
      </PhotoBand>
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-8 sm:px-8 sm:py-10">{children}</div>
    </>
  );
}

export function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3"><h2 className="text-xl">{title}</h2>{aside}</div>
      {children}
    </section>
  );
}

export const Sheet = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`panel ${className}`}>{children}</div>;
export const Rows = ({ children }: { children: React.ReactNode }) => <ul className="panel divide-y divide-line px-5 sm:px-7">{children}</ul>;
export const Row = ({ children }: { children: React.ReactNode }) => <li className="py-5">{children}</li>;
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-xl bg-well px-6 py-8 text-soft">{children}</p>;

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="panel overflow-x-auto px-2 py-2 sm:px-3">
      <table className="w-full min-w-[40rem] text-left [&_td]:px-4 [&_td]:py-3.5 [&_td]:align-middle [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
        <thead className="text-[15px] text-soft"><tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const tones = { neutral: "bg-well text-ink", good: "bg-good text-fine", warn: "bg-warn text-caution", bad: "bg-danger text-alarm" };
export const Tag = ({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) => <span className={`inline-block rounded-md px-2.5 py-1 text-sm font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>;

const statuses: Record<string, [string, keyof typeof tones]> = {
  pending: ["Waiting", "warn"], approved: ["Approved", "good"], rejected: ["Rejected", "bad"], cancelled: ["Cancelled", "neutral"],
  submitted: ["With team manager", "warn"], endorsed: ["With director", "warn"],
  active: ["Active", "good"], paused: ["Paused", "warn"], completed: ["Completed", "neutral"],
  prototype: ["Prototype", "warn"], available: ["Available", "good"], retired: ["Retired", "neutral"],
};
export const StatusTag = ({ status }: { status: string }) => <Tag tone={statuses[status]?.[1]}>{statuses[status]?.[0] ?? status}</Tag>;

export const FileLink = ({ id }: { id: number | null }) => id === null ? null : <a className="link mt-1 inline-flex w-fit items-center gap-1.5 text-[15px]" href={`/api/files/${id}`}><Paperclip size={16} aria-hidden />Download attachment</a>;


export function Progress({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-well" role="progressbar" aria-label="Progress" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-action" style={{ width: `${value}%` }} /></div>
      <span className="text-[15px] tabular-nums">{value}%</span>
    </div>
  );
}

/** One large live number on a navy card. */
export function Tile({ label, value, note, alarm = false, icon }: { label: string; value: string; note: React.ReactNode; alarm?: boolean; icon: React.ReactNode }) {
  return (
    <div className={`grid content-between gap-5 rounded-xl p-5 text-white ${alarm ? "bg-[#9c1c34]" : "bg-card"}`}>
      <div className="flex items-center justify-between gap-2"><span className="font-medium">{label}</span><span aria-hidden className={alarm ? "" : "text-bright"}>{icon}</span></div>
      <div><p className="text-[clamp(1.7rem,3.2vw,2.3rem)] leading-none font-semibold tabular-nums">{value}</p><p className={`mt-2.5 text-[15px] ${alarm ? "" : "text-[#cdd3f7]"}`}>{note}</p></div>
    </div>
  );
}
