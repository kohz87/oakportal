import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createContactAction } from "../actions/create-contact-action";
import { ContactForm } from "../_components/ContactForm";

export const metadata: Metadata = { title: "Add contact · Oakportal" };

export default async function Page() {
  await requireCtx();
  return (
    <>
      <PageHead
        back="/contacts"
        breadcrumb={<Link href="/contacts">Contacts</Link>}
        title="Add contact"
        subtitle="An individual (director, shareholder) or a corporate (company, organisation)"
      />
      <ContactForm mode="create" action={createContactAction} cancelHref="/contacts" />
    </>
  );
}
