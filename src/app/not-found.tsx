import Link from "next/link";
export default function NotFound() {
  return <main className="mx-auto max-w-xl px-6 py-24"><h1 className="text-3xl">Page not found</h1><p className="mt-3 text-soft">The link may be old, or the item was deleted.</p><Link href="/" className="btn mt-6">Go to the home page</Link></main>;
}
