import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { PhotoBand } from "@/components/photo";
import { DEV_DEMO_PASSWORD } from "@/db/seed";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login() {
  if (await currentUser()) redirect("/dashboard");
  return (
    <PhotoBand photo="towers" priority className="grid flex-1 place-items-center">
    <div className="grid w-full max-w-md gap-4 px-4 pt-[calc(var(--head)+1.5rem)] pb-14">
      <div className="rounded-xl bg-panel p-7 text-ink sm:p-9"><h1 className="text-3xl">Sign in</h1><p className="mt-2 mb-7 text-soft">Use the account the lab gave you.</p><LoginForm /></div>
      {process.env.NODE_ENV !== "production" && (
        <div className="rounded-xl bg-white/12 p-6 text-[15px]">
          <h2 className="font-semibold">Demo accounts (development only)</h2>
          <p className="mt-1">Password: <code className="font-semibold">{process.env.DEMO_PASSWORD || DEV_DEMO_PASSWORD}</code></p>
          <p className="mt-2">admin, director, vicerector, manager, resources, researcher or ministry, followed by <span className="break-all">@demo.smartcampus.example</span></p>
        </div>
      )}
    </div>
    </PhotoBand>
  );
}
