import type { Metadata } from "next";
import { sendMessage } from "@/actions/account";
import { ActionForm, Field } from "@/components/form";
import { Page } from "@/components/ui";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <Page photo="chemistry" title="Contact the lab" intro="Ask for an account, arrange a visit or report a problem. Your message goes to the lab's administrators.">
      <ActionForm action={sendMessage} submit="Send message" className="panel max-w-2xl p-6 sm:p-8">
        <Field label="Name" name="name" autoComplete="name" maxLength={80} required />
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Message" name="body" as="textarea" rows={6} maxLength={2000} required />
        <div className="hidden" aria-hidden><input name="website" tabIndex={-1} autoComplete="off" /></div>
      </ActionForm>
    </Page>
  );
}
