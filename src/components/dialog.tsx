"use client";

import { useId, useRef } from "react";
import { Plus, X } from "lucide-react";

/** A button that opens its form in a dialog. The form closes it after saving. */
export function Expand({ label, children }: { label: string; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return (
    <>
      <button type="button" className="btn justify-self-start" onClick={() => dialog.current?.showModal()}><Plus size={19} aria-hidden />{label}</button>
      <dialog ref={dialog} aria-labelledby={title} className="m-auto max-h-[92dvh] w-[min(40rem,calc(100vw-1.5rem))] rounded-3xl bg-panel text-ink"
        onClick={(event) => { if (event.target === dialog.current) dialog.current?.close(); }}>
        <div className="p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 id={title} className="text-2xl">{label}</h2>
            <button type="button" className="btn-icon !bg-well !shadow-none" aria-label="Close" onClick={() => dialog.current?.close()}><X size={20} aria-hidden /></button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
