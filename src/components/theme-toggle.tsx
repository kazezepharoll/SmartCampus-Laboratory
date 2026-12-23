"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  return (
    <button type="button" className="btn-glass" aria-label="Switch between light and dark mode" title="Light or dark mode" onClick={() => {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch { /* the choice lasts until the page reloads */ }
    }}>
      <Moon size={20} aria-hidden className="dark:hidden" /><Sun size={20} aria-hidden className="hidden dark:block" />
    </button>
  );
}
