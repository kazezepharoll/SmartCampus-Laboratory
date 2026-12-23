import { ChevronDown, Paperclip } from "lucide-react";

export function Page({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-9">
      <h1 className="text-3xl leading-tight">{title}</h1>
      {intro && <p className="mt-2 max-w-[68ch] text-soft">{intro}</p>}
      <div className="mt-7 grid gap-9">{children}</div>
    </div>
  );
}

export function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3"><h2 className="text-lg">{title}</h2>{aside}</div>
      {children}
    </section>
  );
}

/** A form tucked behind its own button until it's needed. */
export function Expand({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="btn w-fit">{label}<ChevronDown size={17} aria-hidden className="group-open:rotate-180" /></summary>
      <div className="mt-3 max-w-2xl border border-line bg-white p-5">{children}</div>
    </details>
  );
}

export const Sheet = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`border border-line bg-white ${className}`}>{children}</div>;
export const Rows = ({ children }: { children: React.ReactNode }) => <ul className="divide-y divide-line border border-line bg-white">{children}</ul>;
export const Row = ({ children }: { children: React.ReactNode }) => <li className="p-4 sm:px-5">{children}</li>;
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="border border-dashed border-[#93a3c4] px-5 py-6 text-soft">{children}</p>;

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto border border-line bg-white">
      <table className="w-full min-w-[36rem] text-left text-[15px] [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_tbody_tr]:border-t [&_tbody_tr]:border-line">
        <thead className="bg-sheet text-sm"><tr>{head.map((h) => <th key={h} scope="col" className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const tones = { neutral: "bg-[#e4eaf5] text-ink", good: "bg-[#dcf0e7] text-fine", warn: "bg-[#fff0c4] text-caution", bad: "bg-[#fbe3e4] text-alarm" };
export const Tag = ({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) => <span className={`inline-block rounded-sm px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>;

const statuses: Record<string, [string, keyof typeof tones]> = {
  pending: ["Waiting", "warn"], approved: ["Approved", "good"], rejected: ["Rejected", "bad"], cancelled: ["Cancelled", "neutral"],
  submitted: ["With team manager", "warn"], endorsed: ["With director", "warn"],
  active: ["Active", "good"], paused: ["Paused", "warn"], completed: ["Completed", "neutral"],
  prototype: ["Prototype", "warn"], available: ["Available", "good"], retired: ["Retired", "neutral"],
};
export const StatusTag = ({ status }: { status: string }) => <Tag tone={statuses[status]?.[1]}>{statuses[status]?.[0] ?? status}</Tag>;

export const FileLink = ({ id }: { id: number | null }) => id === null ? null : <a className="link inline-flex items-center gap-1 text-sm" href={`/api/files/${id}`}><Paperclip size={15} aria-hidden />Download attachment</a>;

export function Progress({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 bg-[#dfe7f5]" role="progressbar" aria-label="Progress" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-action" style={{ width: `${value}%` }} /></div>
      <span className="text-sm tabular-nums">{value}%</span>
    </div>
  );
}
