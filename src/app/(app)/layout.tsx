import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import { Bell, LogOut } from "lucide-react";
import { logout } from "@/actions/account";
import { Brand } from "@/components/brand";
import { NavLinks, TabBar, type NavGroup } from "@/components/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Avatar } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can, roleLabel, type Capability } from "@/lib/roles";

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
      <Link href="/profile" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl"><Avatar name={user.name} /><span className="min-w-0"><span className="block truncate font-semibold">{user.name}</span><span className="block text-sm text-soft">{roleLabel[user.role]}</span></span></Link>
      <form action={logout}><button className="btn-icon !shadow-none hover:!bg-well" aria-label="Sign out" title="Sign out"><LogOut size={20} aria-hidden /></button></form>
    </div>
  );
  const tools = (
    <div className="flex gap-2">
      <ThemeToggle />
      <Link href="/notifications" className="btn-icon" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}><Bell size={20} aria-hidden />{unread > 0 && <span className="absolute -top-1 -right-1 min-w-5.5 rounded-full bg-lamp px-1.5 text-center text-sm leading-5.5 font-semibold text-on-lit tabular-nums">{unread > 99 ? "99+" : unread}</span>}</Link>
    </div>
  );
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[18.5rem_minmax(0,1fr)]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-40 focus:rounded-full focus:bg-panel focus:px-5 focus:py-3">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh p-4 pr-0 lg:block">
        <div className="panel flex h-full flex-col">
          <div className="flex items-center justify-between gap-2 px-6 pt-6 pb-5"><Brand href="/dashboard" /></div>
          <div className="flex-1 overflow-y-auto px-3 pb-3"><NavLinks groups={groups} /></div>
          <div className="border-t border-line p-4">{account}</div>
        </div>
      </aside>
      <div className="relative pb-24 lg:pb-0">
        <header className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-8 lg:absolute lg:top-9 lg:right-0 lg:z-10 lg:p-0 lg:pr-8"><div className="lg:hidden"><Brand href="/dashboard" /></div>{tools}</header>
        <main id="content" className="[&_h1]:lg:pr-4">{children}</main>
      </div>
      <TabBar groups={groups}>{account}</TabBar>
    </div>
  );
}
