"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "./form";

export type NavItem = { href: string; label: string; count?: number };

function Links({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <ul className="grid gap-0.5">
      {items.map((item) => {
        const here = path === item.href || path.startsWith(`${item.href}/`);
        return (
          <li key={item.href}>
            <Link href={item.href} aria-current={here ? "page" : undefined} className={`flex min-h-10 items-center justify-between rounded-sm px-3 text-[15px] ${here ? "bg-blueprint font-semibold text-white" : "hover:bg-sheet"}`}>
              {item.label}
              {!!item.count && <span className="rounded-sm bg-lamp px-1.5 text-sm font-bold text-ink tabular-nums">{item.count}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export const SideNav = ({ items }: { items: NavItem[] }) => <nav aria-label="Main"><Links items={items} /></nav>;
export const MobileNav = ({ items }: { items: NavItem[] }) => (
  <Menu label="Menu" className="[&>div]:absolute [&>div]:inset-x-0 [&>div]:top-full [&>div]:z-20 [&>div]:max-h-[80dvh] [&>div]:overflow-auto [&>div]:border-b [&>div]:border-line [&>div]:bg-white [&>div]:p-3"><nav aria-label="Main"><Links items={items} /></nav></Menu>
);
