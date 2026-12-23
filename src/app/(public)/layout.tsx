import Link from "next/link";
import { site } from "@/lib/site";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3 sm:px-8">
          <Link href="/" className="py-1 font-bold" style={{ fontStretch: "112%" }}>{site.name}</Link>
          <div className="flex items-center gap-5 text-[15px] font-medium">
            <Link href="/news" className="py-2 hover:text-action">News</Link>
            <Link href="/contact" className="py-2 hover:text-action">Contact</Link>
            <Link href="/login" className="btn">Sign in</Link>
          </div>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line bg-white"><p className="mx-auto max-w-6xl px-4 py-5 text-sm text-soft sm:px-8">{site.name}, {site.institution}</p></footer>
    </div>
  );
}
