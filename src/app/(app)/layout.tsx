import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import Image from "next/image";
import { Bell, LogOut } from "lucide-react";
import { logout } from "@/actions/account";
import { Brand } from "@/components/brand";
import { NavLinks, TabBar, type NavGroup } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import scientist from "@/assets/scientist.png";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can, roleLabel, type Capability } from "@/lib/roles";
import { site } from "@/lib/site";

const nav: [string, [string, string, Capability | null][]][] = [
  ["", [["/dashboard", "Dashboard", null]]],
  ["Laboratory", [["/lab", "Live lab", "lab.view"], ["/bookings", "Bookings", "bookings.create"], ["/rooms", "Rooms", "lab.view"]]],
  ["Research", [["/projects", "Projects", null], ["/proposals", "Proposals", "proposals.view"], ["/products", "Products", null], ["/reports", "Reports", null]]],
  ["Management", [["/constraints", "Constraints", null], ["/posts", "Posts", "posts.write"], ["/people", "People", "people.manage"], ["/access", "Access", "access.manage"], ["/messages", "Messages", "messages.view"]]],
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const db = await getDb();
  const [{ unread }] = await db.select({ unread: count() }).from(t.notifications).where(and(eq(t.notifications.userId, user.id), eq(t.notifications.read, false)));
  const groups: NavGroup[] = nav.map(([title, items]) => ({ title, items: items.filter(([, , cap]) => !cap || can(user.role, cap)).map(([href, label]) => ({ href, label })) }));
  const account = (
    <div className="flex items-center gap-3">
      <Link href="/profile" className="min-w-0 flex-1 rounded-lg hover:text-bright"><span className="block truncate font-medium">{user.name}</span><span className="block text-sm text-lavender">Your profile</span></Link>
      <form action={logout}><button className="btn-glass" aria-label="Sign out" title="Sign out"><LogOut size={20} aria-hidden /></button></form>
    </div>
  );
  const tools = (
    <div className="flex gap-2">
      <ThemeToggle />
      <Link href="/notifications" className="btn-glass" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}><Bell size={20} aria-hidden />{unread > 0 && <span className="absolute -top-1 -right-1 min-w-5.5 rounded-full bg-bright px-1.5 text-center text-sm leading-5.5 font-semibold text-navy tabular-nums">{unread > 99 ? "99+" : unread}</span>}</Link>
    </div>
  );
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-40 focus:rounded-lg focus:bg-panel focus:px-5 focus:py-3">Skip to content</a>
      <aside className="on-navy sticky top-0 hidden h-dvh flex-col bg-navy text-white lg:flex">
        <Link href="/dashboard" className="flex items-center gap-3.5 px-5 pt-6 pb-5">
          <Image src={scientist} alt="" width={64} height={64} priority className="rounded-full bg-white" />
          <span className="text-[17px] leading-snug font-semibold">{roleLabel[user.role]}&rsquo;s work</span>
        </Link>
        <div className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-color:#4b4f8f_transparent] [scrollbar-width:thin]"><NavLinks groups={groups} /></div>
        <div className="border-t border-white/15 p-4 pl-5">{account}</div>
      </aside>
      <div className="relative pb-24 lg:pb-0">
        <header className="on-navy flex items-center justify-between gap-3 bg-navy px-4 py-3 text-white sm:px-8 lg:absolute lg:top-7 lg:right-0 lg:z-10 lg:bg-transparent lg:p-0 lg:pr-8"><div className="flex items-center gap-3 lg:hidden"><Brand href="/dashboard" size={44} /><span className="font-semibold">{site.name}</span></div>{tools}</header>
        <main id="content">{children}</main>
      </div>
      <TabBar groups={groups}>{account}</TabBar>
    </div>
  );
}
