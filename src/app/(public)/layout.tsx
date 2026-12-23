import Link from "next/link";
import { Brand } from "@/components/brand";
import { PublicNav } from "@/components/public-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/lib/site";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col [--head:6.5rem]">
      <header className="on-navy absolute inset-x-0 top-0 z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-5 text-white sm:px-8">
        <Brand href="/" size={76} />
        <div className="flex items-center gap-2 sm:gap-4"><PublicNav /><ThemeToggle /></div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="on-navy bg-navy text-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-7 sm:px-8"><p>{site.name}, {site.institution}</p><nav aria-label="Footer" className="-ml-3 flex text-[15px]"><Link href="/news" className="nav-line">News</Link><Link href="/contact" className="nav-line">Contact</Link><Link href="/login" className="nav-line">Sign in</Link></nav></div></footer>
    </div>
  );
}
