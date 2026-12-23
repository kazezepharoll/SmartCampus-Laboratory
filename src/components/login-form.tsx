"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login } from "@/actions/account";
import { Field } from "./form";

export function LoginForm() {
  const [result, action, pending] = useActionState(login, {});
  return (
    <form action={action} className="grid gap-5">
      <Field label="Email" name="email" type="email" autoComplete="username" required />
      <Field label="Password" name="password" type="password" autoComplete="current-password" required />
      {result.error && <p role="alert" className="text-sm font-medium text-alarm">{result.error}</p>}
      <button className="btn !min-h-12 w-full" disabled={pending} aria-busy={pending}>Sign in</button>
      <p className="text-[15px] text-soft">Forgot your password or need an account? <Link href="/contact" className="link">Contact the lab</Link>.</p>
    </form>
  );
}
