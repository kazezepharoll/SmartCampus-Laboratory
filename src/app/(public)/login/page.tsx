import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { LoginForm } from "@/components/login-form";
import { Page } from "@/components/ui";
import { DEV_DEMO_PASSWORD } from "@/db/seed";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login() {
  if (await currentUser()) redirect("/dashboard");
  return (
    <Page title="Sign in" intro="Use the account the lab gave you.">
      <div className="max-w-md"><LoginForm /></div>
      {process.env.NODE_ENV !== "production" && (
        <div className="max-w-md border border-line bg-white p-4 text-[15px]">
          <h2 className="font-semibold">Demo accounts (development only)</h2>
          <p className="mt-1">Password: <code className="font-semibold">{process.env.DEMO_PASSWORD || DEV_DEMO_PASSWORD}</code></p>
          <p className="mt-2 text-soft">admin, director, vicerector, manager, resources, researcher or ministry, followed by <span className="break-all">@demo.smartcampus.example</span></p>
        </div>
      )}
    </Page>
  );
}
