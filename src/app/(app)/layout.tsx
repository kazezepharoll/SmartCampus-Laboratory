import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import { logout } from "@/actions/account";
import { MobileNav, SideNav, type NavItem } from "@/components/nav";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can, roleLabel, type Capability } from "@/lib/roles";
import { site } from "@/lib/site";

const nav: [string, string, Capability | null][] = [
  ["/dashboard", "Dashboard", null], ["/lab", "Live lab", "lab.view"], ["/bookings", "Bookings", "bookings.create"], ["/rooms", "Rooms", "lab.view"],
  ["/projects", "Projects", null], ["/proposals", "Proposals", "proposals.view"], ["/products", "Products", null], ["/reports", "Reports", null],
  ["/posts", "Posts", "posts.write"], ["/constraints", "Constraints", null], ["/people", "People", "people.manage"], ["/access", "Access", "access.manage"], ["/messages", "Messages", "messages.view"], ["/notifications", "Notifications", null],
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const db = await getDb();
  const [{ unread }] = await db.select({ unread: count() }).from(t.notifications).where(and(eq(t.notifications.userId, user.id), eq(t.notifications.read, false)));
  const items: NavItem[] = nav.filter(([, , cap]) => !cap || can(user.role, cap)).map(([href, label]) => ({ href, label, count: href === "/notifications" ? unread : 0 }));
  const account = (
    <div className="flex items-center justify-between gap-3">
      <Link href="/profile" className="min-w-0 hover:text-action"><span className="block truncate font-semibold">{user.name}</span><span className="block text-sm text-soft">{roleLabel[user.role]}</span></Link>
      <form action={logout}><button className="btn-quiet whitespace-nowrap">Sign out</button></form>
    </div>
  );
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-white focus:p-3">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white lg:flex">
        <Link href="/dashboard" className="px-6 pt-6 pb-4"><span className="block text-lg leading-tight font-bold" style={{ fontStretch: "112%" }}>{site.name}</span><span className="text-sm text-soft">{site.institution}</span></Link>
        <div className="flex-1 overflow-y-auto px-3 py-1"><SideNav items={items} /></div>
        <div className="border-t border-line p-4">{account}</div>
      </aside>
      <header className="sticky top-0 z-10 border-b border-line bg-white lg:hidden">
        <div className="flex items-center justify-between px-4 py-2.5"><Link href="/dashboard" className="font-bold">{site.name}</Link><MobileNav items={items} /></div>
      </header>
      <main id="content" className="min-w-0">{children}<div className="border-t border-line bg-white p-4 lg:hidden">{account}</div></main>
    </div>
  );
}
