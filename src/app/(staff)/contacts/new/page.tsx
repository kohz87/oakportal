import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth/require-ctx";
import { hasPermission } from "@/lib/permissions/has-permission";
import { loadResponseContact } from "@/server/contacts/from-response/load-response-contact";
import { createContactAction } from "../actions/create-contact-action";
import { AddContactHead } from "../_components/AddContactHead";
import { ContactForm } from "../_components/ContactForm";

export const metadata: Metadata = { title: "Add contact · Oakportal" };

// Add contact. ?response= fills it in from that form submission, to check and change before it is saved.
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await requireCtx();
  const { response } = await searchParams;
  const [readForms, create, canLink] = await Promise.all([hasPermission(ctx, "forms", "read"), hasPermission(ctx, "contacts", "create"), hasPermission(ctx, "forms", "update")]);
  const canFill = readForms && create;
  const found = canFill && typeof response === "string" ? await loadResponseContact(ctx, response) : null;
  const filled = found && !found.linkedContactId ? found.contact : null;
  const problem = canFill && typeof response === "string" && !filled ? (found ? "That form submission is linked to a contact already, so nothing was filled in." : "That form submission is no longer there.") : undefined;
  return (
    <>
      <AddContactHead canFill={canFill} canLink={canLink} filled={filled} problem={problem} />
      <ContactForm key={filled?.responseId ?? "blank"} mode="create" action={createContactAction} filled={filled ?? undefined} cancelHref="/contacts" />
    </>
  );
}
