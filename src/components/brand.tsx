import Link from "next/link";
import { site } from "@/lib/site";

export function Brand({ href, compact = false }: { href: string; compact?: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl">
      <svg viewBox="0 0 32 32" className="size-10 shrink-0" aria-hidden><rect width="32" height="32" rx="9" fill="#0c6a63" /><rect x="6" y="6" width="11" height="9" rx="3" fill="#ffd46b" /><rect x="19" y="6" width="7" height="9" rx="3" fill="#fff" opacity=".55" /><rect x="6" y="17" width="7" height="9" rx="3" fill="#fff" opacity=".55" /><rect x="15" y="17" width="11" height="9" rx="3" fill="#fff" /></svg>
      <span className="leading-tight"><span className="block font-semibold tracking-tight">{site.name}</span><span className={`text-[13px] text-soft ${compact ? "hidden sm:block" : "block"}`}>{site.institution}</span></span>
    </Link>
  );
}
