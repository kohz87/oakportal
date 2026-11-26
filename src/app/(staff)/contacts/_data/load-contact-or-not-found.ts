import { notFound } from "next/navigation";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { getContact } from "@/server/contacts/get-contact";

// The contact with its details and company links, or the Next.js not-found page.
export async function loadContactOrNotFound(ctx: Ctx, contactId: string) {
  try {
    return await getContact(ctx, { contactId });
  } catch (err) {
    if (err instanceof NotFoundError) notFound();
    throw err;
  }
}
