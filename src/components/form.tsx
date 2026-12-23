"use client";

import { useId, useRef, useState } from "react";
import type { Result } from "@/lib/action";
import { toast } from "./toast";

type Action = (previous: Result, form: FormData) => Promise<Result>;

function Message({ result }: { result: Result }) {
  if (!result.error && !result.ok) return null;
  return (
    <div role={result.error ? "alert" : "status"} className={`text-sm font-medium ${result.error ? "text-alarm" : "text-fine"}`}>
      {result.error ?? result.ok}
      {result.secret && <code className="mt-2 block w-full rounded-xl bg-well p-3 text-sm break-all text-ink select-all">{result.secret}</code>}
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
      className={`grid gap-5 ${className}`}
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        try {
          const next = await action({}, new FormData(event.currentTarget));
          if (next?.ok && !next.secret) {
            // Done: confirm in a toast and close the dialog the form sits in, if any.
            toast(next.ok);
            setResult({});
            form.current?.closest("dialog")?.close();
          } else setResult(next ?? {});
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
export function ActionButton({ action, values, label, className = "btn-quiet", confirm, switchOn }: { action: Action; values: Record<string, string | number>; label: string; className?: string; confirm?: string; /** Draws the button as a switch in this position. */ switchOn?: boolean }) {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [asking, setAsking] = useState(false);
  const go = async () => {
    setPending(true);
    setError(undefined);
    const form = new FormData();
    for (const [name, value] of Object.entries(values)) form.set(name, String(value));
    try {
      const result = await action({}, form);
      if (result?.error) setError(result.error);
      else if (result?.ok) toast(result.ok);
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setPending(false);
      setAsking(false);
    }
  };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {asking && <span className="text-[15px]">{confirm}</span>}
      {switchOn !== undefined ? (
        <button type="button" role="switch" aria-checked={switchOn} aria-label={label} disabled={pending} onClick={go} className={`h-8 w-14 rounded-full p-1 ${switchOn ? "bg-action" : "bg-edge"}`}>
          <span className={`switch-knob block size-6 rounded-full bg-panel ${switchOn ? "translate-x-6" : ""}`} />
        </button>
      ) : (
        <button type="button" className={className} disabled={pending} aria-busy={pending} onClick={() => (confirm && !asking ? setAsking(true) : go())}>{label}</button>
      )}
      {asking && <button type="button" className="btn-quiet" onClick={() => setAsking(false)}>Keep</button>}
      {error && <span role="alert" className="text-sm font-medium text-alarm">{error}</span>}
    </span>
  );
}

type FieldProps = { label: string; name: string; hint?: string; as?: "input" | "textarea" } & React.InputHTMLAttributes<HTMLInputElement> & { rows?: number };
export function Field({ label, hint, as = "input", rows = 4, className = "", ...props }: FieldProps) {
  const id = useId();
  const describedBy = hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">{label}</label>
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
      <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">{label}</label>
      <select id={id} className="field" {...props}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </div>
  );
}

export const FileField = ({ hint = "Optional. Up to 4 MB." }: { hint?: string }) => <Field label="Attachment" name="file" type="file" hint={hint} />;

