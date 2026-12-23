import type { Metadata, Viewport } from "next";
import { Toaster } from "@/components/toast";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${site.name}, ${site.institution}`, template: `%s | ${site.name}` },
  description: `Rooms, projects and live conditions in the laboratories of ${site.institution}.`,
};
export const viewport: Viewport = { themeColor: [{ media: "(prefers-color-scheme: light)", color: "#16163b" }, { media: "(prefers-color-scheme: dark)", color: "#0b0d26" }], viewportFit: "cover" };

/** Runs before the first paint, so the page never flashes the wrong mode. */
const applyTheme = `(()=>{const m=matchMedia("(prefers-color-scheme: dark)");const set=()=>{let t=null;try{t=localStorage.getItem("theme")}catch{}document.documentElement.dataset.theme=t==="dark"||t==="light"?t:m.matches?"dark":"light"};set();m.addEventListener("change",set)})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: applyTheme }} /></head>
      <body className="min-h-full">{children}<Toaster /></body>
    </html>
  );
}
