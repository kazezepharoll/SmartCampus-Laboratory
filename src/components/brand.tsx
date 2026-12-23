import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/logo.png";
import { site } from "@/lib/site";

/** The lab's round logo. */
export const Brand = ({ href, size = 64 }: { href: string; size?: number }) => (
  <Link href={href} aria-label={`${site.name}, home`} className="block shrink-0 rounded-full bg-white p-0.5"><Image src={logo} alt="" width={size} height={size} priority /></Link>
);
