"use client";

import { useActionState } from "react";
import type { Result } from "@/lib/action";
import { Field } from "./form";

export function DecisionForm({ action, proposalId, accept }: { action: (p: Result, f: FormData) => Promise<Result>; proposalId: number; accept: { value: string; label: string } }) {
  const [result, run, pending] = useActionState(action, {});
  return (
    <form action={run} className="mt-1 grid max-w-xl gap-3">
      <input type="hidden" name="proposalId" value={proposalId} />
      <Field label="Note to the author" name="note" as="textarea" rows={2} maxLength={1000} hint="Required when you reject." />
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" name="decision" value={accept.value} disabled={pending}>{accept.label}</button>
        <button className="btn-danger" name="decision" value="rejected" disabled={pending}>Reject</button>
        {result.error && <p role="alert" className="text-sm font-medium text-alarm">{result.error}</p>}
      </div>
    </form>
  );
}
