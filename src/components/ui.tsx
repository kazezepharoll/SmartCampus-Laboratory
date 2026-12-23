import { ArrowLeft, Paperclip } from "lucide-react";
import Link from "next/link";
export { Expand } from "./dialog";

export function Page({ title, intro, back, action, children }: { title: string; intro?: string; back?: { href: string; label: string }; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-10 sm:px-8 lg:pt-9">
      {back && <Link href={back.href} className="link mb-3 inline-flex items-center gap-1.5"><ArrowLeft size={18} aria-hidden />{back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 lg:min-h-11">
        <div className="max-w-[42rem]"><h1 className="text-[clamp(1.85rem,4vw,2.5rem)] leading-tight">{title}</h1>{intro && <p className="mt-1.5 text-[17px] text-soft">{intro}</p>}</div>
        {action && <div className="flex flex-wrap gap-3">{action}</div>}
      </div>
      <div className="mt-7 grid gap-10">{children}</div>
    </div>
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
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-3xl bg-well px-6 py-8 text-soft">{children}</p>;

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

const tones = { neutral: "bg-well text-ink", good: "bg-air text-fine", warn: "bg-power text-caution", bad: "bg-danger text-alarm" };
export const Tag = ({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) => <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>;

const statuses: Record<string, [string, keyof typeof tones]> = {
  pending: ["Waiting", "warn"], approved: ["Approved", "good"], rejected: ["Rejected", "bad"], cancelled: ["Cancelled", "neutral"],
  submitted: ["With team manager", "warn"], endorsed: ["With director", "warn"],
  active: ["Active", "good"], paused: ["Paused", "warn"], completed: ["Completed", "neutral"],
  prototype: ["Prototype", "warn"], available: ["Available", "good"], retired: ["Retired", "neutral"],
};
export const StatusTag = ({ status }: { status: string }) => <Tag tone={statuses[status]?.[1]}>{statuses[status]?.[0] ?? status}</Tag>;

export const FileLink = ({ id }: { id: number | null }) => id === null ? null : <a className="link mt-1 inline-flex w-fit items-center gap-1.5 text-[15px]" href={`/api/files/${id}`}><Paperclip size={16} aria-hidden />Download attachment</a>;

const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).filter(Boolean).slice(0, 2).join("").toUpperCase();
export const Avatar = ({ name }: { name: string }) => <span aria-hidden className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-people font-semibold text-ink">{initials(name)}</span>;

export function Progress({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-well" role="progressbar" aria-label="Progress" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-action" style={{ width: `${value}%` }} /></div>
      <span className="text-[15px] tabular-nums">{value}%</span>
    </div>
  );
}

const tints = { warm: "bg-warm", air: "bg-air", power: "bg-power", people: "bg-people", alarm: "bg-danger" };
/** One large live number. */
export function Tile({ label, value, note, tint, icon }: { label: string; value: string; note: React.ReactNode; tint: keyof typeof tints; icon: React.ReactNode }) {
  return (
    <div className={`grid content-between gap-5 rounded-3xl p-5 ${tints[tint]}`}>
      <div className="flex items-center justify-between gap-2"><span className="font-medium">{label}</span><span aria-hidden>{icon}</span></div>
      <div><p className={`text-[clamp(1.75rem,3.4vw,2.4rem)] leading-none font-semibold tracking-tight tabular-nums ${tint === "alarm" ? "text-alarm" : ""}`}>{value}</p><p className="mt-2 text-[15px]">{note}</p></div>
    </div>
  );
}
