"use server";

import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth/require-ctx";
import { createForm } from "@/server/forms/create-form";
import { revalidateForms } from "../_lib/revalidate-forms";

// "New form": makes an "Untitled form" draft at once and opens its builder, as the mockup does.
export async function createUntitledFormAction(): Promise<void> {
  const ctx = await requireCtx();
  const form = await createForm(ctx, { title: "Untitled form", tags: [] });
  revalidateForms(form.id);
  redirect("/documents/forms/" + form.id + "/builder");
}
