import { resolveFormChildren } from "./resolve-form-children.mjs";
import { firstRecordId } from "./first-record-id.mjs";
import { readSeedValue } from "./read-seed-value.mjs";
import { resolvedIds } from "./resolved-ids.mjs";

// Task rows open a drawer (/tasks?task=<id>), so the task id is read from that link form.
// After sign-in, finds one real id per record kind by opening the list pages. The first seeded company is found by
// its UEN and a seeded contact by email. Anything not found falls back to CHECK_*_ID, then to "sample".
export async function resolveIds(page) {
  const uen = await readSeedValue("prisma/seed-data/crm/companies-data.ts", /uen:\s*"([^"]+)"/);
  const email = await readSeedValue("prisma/seed-data/crm/contacts-data.ts", /email:\s*"([^"]+)"/);
  const lists = {
    company: [uen ? "/companies?q=" + encodeURIComponent(uen) : "/companies", "/companies/"],
    contact: [email ? "/contacts?q=" + encodeURIComponent(email) : "/contacts", "/contacts/"],
    task: ["/tasks", "/tasks?task="],
    // Pipeline cards keep Open in a "..." menu, so the first card's menu is opened first.
    pipeline: ["/pipelines", "/pipelines/", 'main button[aria-label^="More for"]'],
    automation: ["/automations", "/automations/"],
    rule: ["/setup/rules", "/setup/rules/"],
    vault: ["/documents/vault", "/documents/vault/"],
    generated: ["/documents/generated", "/documents/generated/"],
    envelope: ["/documents/esigning", "/documents/esigning/"],
    form: ["/documents/forms", "/documents/forms/"],
    template: ["/setup/templates", "/documents/generate?template="],
    partial: ["/setup/sections", "/setup/sections/"],
  };
  for (const [kind, [url, prefix, opener]] of Object.entries(lists)) {
    resolvedIds[kind] = (await firstRecordId(page, url, prefix, opener)) || process.env["CHECK_" + kind.toUpperCase() + "_ID"] || "";
  }
  // A draft of the list opens at the last step of Generate documents, so its id stands in another link.
  resolvedIds.generated ||= await firstRecordId(page, "/documents/generated?status=DRAFT", "/documents/generate?document=");
  // The first agreement link on the first company's Services tab; none is seeded, so this is usually empty.
  resolvedIds.agreement = resolvedIds.company
    ? (await firstRecordId(page, "/companies/" + resolvedIds.company + "?tab=services", "/money/agreements/")) || process.env.CHECK_AGREEMENT_ID || ""
    : "";
  // The first document request link on the first company's Documents tab (/preview/request/<id>).
  resolvedIds.request = resolvedIds.company
    ? (await firstRecordId(page, "/companies/" + resolvedIds.company + "?tab=documents", "/preview/request/")) || process.env.CHECK_REQUEST_ID || ""
    : "";
  await resolveFormChildren(page);
}
