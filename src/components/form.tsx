"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { Result } from "@/lib/action";

type Action = (previous: Result, form: FormData) => Promise<Result>;

function Submit({ label, className, confirm }: { label: React.ReactNode; className: string; confirm?: string }) {
  const { pending } = useFormStatus();
  const [asking, setAsking] = useState(false);
  if (confirm && !asking) return <button type="button" className={className} onClick={() => setAsking(true)}>{label}</button>;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {confirm && <span className="text-sm">{confirm}</span>}
      <button type="submit" className={className} disabled={pending} aria-busy={pending}>{label}</button>
      {confirm && <button type="button" className="btn-quiet" onClick={() => setAsking(false)}>Keep</button>}
    </span>
  );
}

function Message({ result }: { result: Result }) {
  if (!result.error && !result.ok) return null;
  return (
    <div role={result.error ? "alert" : "status"} className={`text-sm font-medium ${result.error ? "text-alarm" : "text-fine"}`}>
      {result.error ?? result.ok}
      {result.secret && <code className="mt-2 block w-full rounded-sm border border-line bg-sheet p-2 text-sm break-all text-ink select-all">{result.secret}</code>}
    </div>
  );
}

/** A full form. What was typed stays put after an error and clears after a success. */
export function ActionForm({ action, submit, children, keep = false, className = "" }: { action: Action; submit: string; children: React.ReactNode; keep?: boolean; className?: string }) {
  const [result, setResult] = useState<Result>({});
  const [pending, setPending] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form
      ref={form}
      className={`grid gap-4 ${className}`}
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        try {
          const next = await action({}, new FormData(event.currentTarget));
          setResult(next ?? {});
          if (next?.ok && !keep) form.current?.reset();
        } catch (error) {
          // Redirects travel as errors and must reach the router.
          if (error && typeof error === "object" && "digest" in error) throw error;
          setResult({ error: "Couldn't reach the server. Check your connection and try again." });
        } finally {
          setPending(false);
        }
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn" disabled={pending} aria-busy={pending}>{submit}</button>
        <Message result={result} />
      </div>
    </form>
  );
}

/** A single button that runs an action, with an optional confirmation step. */
export function ActionButton({ action, values, label, className = "btn-quiet", confirm, showOk = false }: { action: Action; values: Record<string, string | number>; label: React.ReactNode; className?: string; confirm?: string; showOk?: boolean }) {
  const [result, run] = useActionState(action, {});
  return (
    <form action={run} className="inline-flex flex-wrap items-center gap-2">
      {Object.entries(values).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      <Submit label={label} className={className} confirm={confirm} />
      <Message result={showOk ? result : { error: result.error }} />
    </form>
  );
}

type FieldProps = { label: string; name: string; hint?: string; as?: "input" | "textarea" } & React.InputHTMLAttributes<HTMLInputElement> & { rows?: number };
export function Field({ label, hint, as = "input", rows = 4, className = "", ...props }: FieldProps) {
  const id = useId();
  const describedBy = hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      {as === "textarea"
        ? <textarea id={id} rows={rows} className="field" aria-describedby={describedBy} {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
        : <input id={id} className="field" aria-describedby={describedBy} {...props} />}
      {hint && <p id={describedBy} className="mt-1 text-sm text-soft">{hint}</p>}
    </div>
  );
}

export type Option = { value: string | number; label: string };
export function SelectField({ label, options, empty, className = "", ...props }: { label: string; name: string; options: Option[]; empty?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
      <select id={id} className="field" {...props}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export const FileField = ({ hint = "Optional. Up to 4 MB." }: { hint?: string }) => <Field label="Attachment" name="file" type="file" hint={hint} />;

/** Closes other open menus when focus or a click moves elsewhere. */
export function Menu({ label, children, className = "" }: { label: React.ReactNode; children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !ref.current?.contains(event.target as Node)) ref.current?.removeAttribute("open");
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, []);
  return (
    <details ref={ref} className={className}>
      <summary className="btn-quiet">{label}</summary>
      <div onClick={(e) => { if ((e.target as HTMLElement).closest("a")) ref.current?.removeAttribute("open"); }}>{children}</div>
    </details>
  );
}
