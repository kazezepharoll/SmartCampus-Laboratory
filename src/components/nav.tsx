"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CalendarDays, DoorOpen, FileText, FlaskConical, House, KeyRound, Lightbulb, Map as MapIcon, Menu, MessageSquare, Newspaper, Package, Scale, Users, X, type LucideIcon } from "lucide-react";

const icons: Record<string, LucideIcon> = {
  "/dashboard": House, "/lab": MapIcon, "/bookings": CalendarDays, "/rooms": DoorOpen, "/projects": FlaskConical, "/proposals": Lightbulb, "/products": Package, "/reports": FileText,
  "/posts": Newspaper, "/constraints": Scale, "/people": Users, "/access": KeyRound, "/messages": MessageSquare, "/notifications": Bell,
};
export type NavItem = { href: string; label: string };
export type NavGroup = { title: string; items: NavItem[] };

const useHere = () => {
  const path = usePathname();
  return (href: string) => path === href || path.startsWith(`${href}/`);
};

export function NavLinks({ groups, onNavigate }: { groups: NavGroup[]; onNavigate?: () => void }) {
  const here = useHere();
  return (
    <nav aria-label="Main" className="grid gap-4">
      {groups.map((group) => (
        <div key={group.title}>
          {group.title && <p className="px-4 pb-1 text-sm text-lavender/80">{group.title}</p>}
          <ul>
            {group.items.map(({ href, label }) => {
              const Icon = icons[href];
              return <li key={href} className="border-b border-white/10 py-0.5"><Link href={href} onClick={onNavigate} aria-current={here(href) ? "page" : undefined} className={`flex min-h-10 items-center gap-3 rounded-lg px-4 text-[15px] ${here(href) ? "bg-[#0b7a23] font-medium text-white" : "text-lavender hover:bg-white/10 hover:text-white"}`}><Icon size={19} aria-hidden />{label}</Link></li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Phones: the most used pages along the bottom, everything else behind Menu. */
export function TabBar({ groups, children }: { groups: NavGroup[]; children: React.ReactNode }) {
  const here = useHere();
  const sheet = useRef<HTMLDialogElement>(null);
  const all = groups.flatMap((g) => g.items);
  const tabs = ["/dashboard", "/lab", "/bookings", "/projects"].map((href) => all.find((i) => i.href === href)).filter((i): i is NavItem => !!i);
  const close = () => sheet.current?.close();
  const item = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium";
  return (
    <>
      <div className="fixed inset-x-3 bottom-3 z-30 flex on-navy rounded-xl bg-navy p-1.5 text-lavender shadow-panel lg:hidden">
        {tabs.map(({ href, label }) => {
          const Icon = icons[href];
          return <Link key={href} href={href} aria-current={here(href) ? "page" : undefined} className={`${item} ${here(href) ? "bg-[#0b7a23] text-white" : ""}`}><Icon size={21} aria-hidden />{label === "Dashboard" ? "Home" : label}</Link>;
        })}
        <button type="button" className={item} onClick={() => sheet.current?.showModal()}><Menu size={21} aria-hidden />Menu</button>
      </div>
      <dialog ref={sheet} aria-label="Menu" className="mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-none on-navy rounded-t-2xl bg-navy text-white" onClick={(e) => { if (e.target === sheet.current) close(); }}>
        <div className="p-5 pb-8">
          <div className="mb-4 flex justify-end"><button type="button" className="btn-glass" aria-label="Close menu" onClick={close}><X size={20} aria-hidden /></button></div>
          <NavLinks groups={groups} onNavigate={close} />
          <div className="mt-6 border-t border-white/15 pt-5" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) close(); }}>{children}</div>
        </div>
      </dialog>
    </>
  );
}
