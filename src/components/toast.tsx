"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";

const EVENT = "scl-toast";
export const toast = (message: string) => window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));

/** Confirms an action after its form has closed. */
export function Toaster() {
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (event: Event) => {
      clearTimeout(timer);
      setMessage({ text: (event as CustomEvent<string>).detail, key: Date.now() });
      timer = setTimeout(() => setMessage(null), 5000);
    };
    window.addEventListener(EVENT, show);
    return () => { clearTimeout(timer); window.removeEventListener(EVENT, show); };
  }, []);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
      {message && <p key={message.key} className="toast flex items-center gap-2.5 rounded-lg bg-[#0b7a23] px-5 py-3 font-medium text-white shadow-panel"><Check size={18} aria-hidden className="shrink-0" />{message.text}</p>}
    </div>
  );
}
