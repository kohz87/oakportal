import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/ui";
import { mainContactDetail } from "@/lib/contacts/main-contact-detail";
import { requireCtx } from "@/lib/auth/require-ctx";
import { updateContactAction } from "../../actions/update-contact-action";
import { CONTACT_PURPOSES } from "../../_lib/contact-purposes";
import { ContactForm } from "../../_components/ContactForm";
import type { ContactFormInitial } from "../../_components/contact-form-initial";
import { loadContactOrNotFound } from "../../_data/load-contact-or-not-found";

export const metadata: Metadata = { title: "Edit contact · Oakportal" };

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const ctx = await requireCtx();
  const { contact, details } = await loadContactOrNotFound(ctx, id);
  // The main email and phone: the primary general one of each kind, or the first.
  const main = (type: "EMAIL" | "PHONE") => mainContactDetail(details, type);
  const initial: ContactFormInitial = {
    contactId: contact.id,
    contactType: contact.contactType,
    fullName: contact.fullName,
    nationality: contact.nationality ?? "",
    identificationType: contact.identificationType ?? "",
    idNumberMasked: contact.idNumberMasked ?? "",
    email: main("EMAIL")?.value ?? "",
    phone: main("PHONE")?.value ?? "",
    emailDetailId: main("EMAIL")?.id ?? "",
    phoneDetailId: main("PHONE")?.id ?? "",
    purposes: CONTACT_PURPOSES.filter((purpose) => [main("EMAIL"), main("PHONE")].some((detail) => detail?.purposes.includes(purpose))),
  };
  return (
    <>
      <PageHead
        back={"/contacts/" + id}
        breadcrumb={
          <>
            <Link href="/contacts">Contacts</Link>
            {" / "}
            <Link href={"/contacts/" + id}>{contact.fullName}</Link>
          </>
        }
        title="Edit contact"
        subtitle="Changes are saved to the audit log"
      />
      <ContactForm mode="edit" action={updateContactAction} initial={initial} cancelHref={"/contacts/" + id} />
    </>
  );
}
