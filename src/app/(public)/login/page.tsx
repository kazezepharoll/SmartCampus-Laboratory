import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { DEV_DEMO_PASSWORD } from "@/db/seed";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login() {
  if (await currentUser()) redirect("/dashboard");
  return (
    <div className="mx-auto grid max-w-md gap-5 px-4 py-12 sm:py-20">
      <div className="panel p-7 sm:p-9"><h1 className="text-4xl">Sign in</h1><p className="mt-2 mb-7 text-soft">Use the account the lab gave you.</p><LoginForm /></div>
      {process.env.NODE_ENV !== "production" && (
        <div className="rounded-3xl bg-power p-6">
          <h2 className="font-semibold">Demo accounts (development only)</h2>
          <p className="mt-1">Password: <code className="font-semibold">{process.env.DEMO_PASSWORD || DEV_DEMO_PASSWORD}</code></p>
          <p className="mt-2">admin, director, vicerector, manager, resources, researcher or ministry, followed by <span className="break-all">@demo.smartcampus.example</span></p>
        </div>
      )}
    </div>
  );
}
