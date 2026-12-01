import type { SearchExtraItem } from "@/components/shell/types";
import type { Ctx } from "@/lib/ctx/types";
import { hasIdNumberText } from "@/lib/crypto/id-number/has-id-number-text";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { codeLabel } from "@/lib/labels/code-label";
import { formatDate } from "@/lib/time/format-date";
import { formatDayKey } from "@/lib/time/format-day-key";
import { joinDetail } from "./join-detail";
import { noneWithoutPermission } from "./none-without-permission";
import { paletteCompanies } from "./palette-companies";
import { paletteDeadlines } from "./palette-deadlines";
import { paletteContactEmails } from "./palette-contact-emails";
import { paletteContacts } from "./palette-contacts";
import { paletteForms } from "./palette-forms";
import { paletteGeneratedDocuments } from "./palette-generated-documents";
import { paletteVaultDocuments } from "./palette-vault-documents";

// Four of each kind: the palette shows at most a dozen results, shared out between the kinds so every kind that matches appears.
const PER_KIND = 4;

/**
 * ID-number text finds nothing. Clients, people, generated documents, vault documents (by file name) and forms whose names match the typed text, for the search
 * palette. Each result has a kind (shown at the right) and a second line that tells similar results apart. Each query checks the same
 * permission and workspace scope as the page it opens, and a kind the person may not read is left out. Names that contain the text come
 * first; the ranking and the limit happen in the database queries. With `only`, just that kind is searched (the client link preview
 * picks a company).
 */
export async function searchPalette(ctx: Ctx, query: string, only?: "companies"): Promise<SearchExtraItem[]> {
  const search = query.trim().slice(0, 100);
  // Text that is an ID number finds nothing of any kind, so a search can never confirm that a number is on file.
  if (search === "" || hasIdNumberText(search)) return [];
  const wants = (kind: "companies" | "other") => only === undefined || only === kind;
  const [companies, contacts, documents, vault, forms, deadlines] = await Promise.all([
    wants("companies") ? noneWithoutPermission(() => paletteCompanies(ctx, search, PER_KIND)) : [],
    wants("other") ? noneWithoutPermission(() => paletteContacts(ctx, search, PER_KIND)) : [],
    wants("other") ? noneWithoutPermission(() => paletteGeneratedDocuments(ctx, search, PER_KIND)) : [],
    wants("other") ? noneWithoutPermission(() => paletteVaultDocuments(ctx, search, PER_KIND)) : [],
    wants("other") ? noneWithoutPermission(() => paletteForms(ctx, search, PER_KIND)) : [],
    wants("other") ? noneWithoutPermission(() => paletteDeadlines(ctx, search, PER_KIND)) : [],
  ]);
  const emails = await paletteContactEmails(ctx, contacts.map((row) => row.id));
  return [
    ...companies.map((row) => ({ id: "company-" + row.id, label: row.name, href: "/companies/" + row.id, hint: "Company", detail: row.uen ? "UEN " + row.uen : undefined })),
    ...contacts.map((row) => ({
      id: "contact-" + row.id,
      label: row.fullName || row.corporateName || "Contact",
      href: "/contacts/" + row.id,
      hint: "Contact",
      detail: joinDetail(emails.get(row.id), row.fullName && row.corporateName ? row.corporateName : null),
    })),
    ...documents.map((row) => ({
      id: "generated-" + row.id,
      label: maskIdText(row.title),
      href: "/documents/generated/" + row.id,
      hint: "Document",
      detail: joinDetail(row.companyName, codeLabel(row.status)),
    })),
    ...vault.map((row) => ({
      id: "vault-" + row.id,
      label: row.fileName,
      href: "/documents/vault/" + row.id,
      hint: "Vault file",
      detail: joinDetail(row.companyName, codeLabel(row.category)),
    })),
    ...forms.map((row) => ({
      id: "form-" + row.id,
      label: maskIdText(row.title),
      href: "/documents/forms/" + row.id,
      hint: "Form",
      detail: joinDetail(codeLabel(row.status), row.submissionsCount === 1 ? "1 response" : row.submissionsCount + " responses", "created " + formatDate(row.createdAt)),
    })),
    ...deadlines.map((row) => ({
      id: "deadline-" + row.id,
      label: row.ruleName,
      href: "/deadlines?deadline=" + row.id,
      hint: "Deadline",
      detail: joinDetail(row.companyName, "due " + formatDayKey(row.dueDay)),
    })),
  ];
}
