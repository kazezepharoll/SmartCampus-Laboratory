import type { Metadata } from "next";
import { changePassword, updateProfile } from "@/actions/account";
import { ActionForm, Field } from "@/components/form";
import { Page, Section } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { roleLabel } from "@/lib/roles";

export const metadata: Metadata = { title: "Profile" };

export default async function Profile() {
  const user = await requireUser();
  return (
    <Page title="Your profile" intro={`${user.email}, ${roleLabel[user.role]}`}>
      <div className="grid items-start gap-8 lg:grid-cols-2"><Section title="Details"><ActionForm action={updateProfile} submit="Save profile" keep className="panel p-6 sm:p-7"><Field label="Name" name="name" defaultValue={user.name} maxLength={80} autoComplete="name" required /><Field label="Phone" name="phone" type="tel" defaultValue={user.phone} maxLength={30} autoComplete="tel" /></ActionForm></Section>
      <Section title="Password"><ActionForm action={changePassword} submit="Change password" className="panel p-6 sm:p-7"><Field label="Current password" name="current" type="password" autoComplete="current-password" required /><Field label="New password" name="next" type="password" autoComplete="new-password" minLength={10} hint="At least 10 characters." required /></ActionForm></Section></div>
    </Page>
  );
}
