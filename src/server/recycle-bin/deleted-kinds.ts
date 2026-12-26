import type { PermissionResource } from "@/lib/permissions/resources";

// The kinds of record the bin lists. Each one is a model that has a deletedAt column.
export const DELETED_KINDS = ["company", "contact", "vault", "template", "partial", "form", "generated"] as const;
export type DeletedKind = (typeof DELETED_KINDS)[number];

export const DELETED_KIND_LABEL: Record<DeletedKind, string> = {
  company: "Company",
  contact: "Contact",
  vault: "Vault document",
  template: "Template",
  partial: "Section",
  form: "Form",
  generated: "Generated document",
};

// The permission resource that governs each kind: a person sees and restores only what their role allows there.
export const DELETED_KIND_RESOURCE: Record<DeletedKind, PermissionResource> = {
  company: "companies",
  contact: "contacts",
  vault: "vault",
  template: "templates",
  partial: "partials",
  form: "forms",
  generated: "generation",
};

// The most records of one kind the list loads (the newest); the counts above the list cover them all.
export const BIN_LIST_LIMIT = 1000;
