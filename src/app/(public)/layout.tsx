import Link from "next/link";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { site } from "@/lib/site";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const links = <><Link href="/news" className="flex min-h-11 items-center rounded-full px-4 font-medium hover:bg-panel">News</Link><Link href="/contact" className="flex min-h-11 items-center rounded-full px-4 font-medium hover:bg-panel">Contact</Link></>;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-5 sm:px-8">
        <Brand href="/" compact />
        <nav aria-label="Main" className="flex items-center gap-1.5"><span className="hidden sm:contents">{links}</span><ThemeToggle /><Link href="/login" className="btn ml-1">Sign in</Link></nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-[15px] text-soft sm:px-8"><p>{site.name}, {site.institution}</p><div className="-ml-4 flex text-ink">{links}</div></footer>
    </div>
  );
}
