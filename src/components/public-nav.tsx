"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["/", "Home"], ["/#laboratories", "Laboratories"], ["/news", "News"], ["/contact", "Contact"], ["/login", "Sign in"]];

/** Phones keep Sign in here. The other pages are in the footer. */
export function PublicNav() {
  const path = usePathname();
  return <nav aria-label="Main" className="flex">{links.map(([href, label]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={`nav-line ${href === "/login" ? "" : "!hidden md:!inline-flex"}`}>{label}</Link>)}</nav>;
}
