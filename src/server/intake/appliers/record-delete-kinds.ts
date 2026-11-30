import type { PermissionResource } from "@/lib/permissions/resources";

// The records an agent may propose moving to the recycle bin. Contacts, forms and generated documents have no soft-delete service
// yet, so they are not listed. Purge and restore are never proposed.
export const RECORD_DELETE_KINDS = ["company", "vault", "template", "partial"] as const;
export type RecordDeleteKind = (typeof RECORD_DELETE_KINDS)[number];

// The permission the delete is checked against, for both the proposal and the approval.
export const DELETE_KIND_RESOURCE: Record<RecordDeleteKind, PermissionResource> = {
  company: "companies",
  vault: "vault",
  template: "templates",
  partial: "partials",
};

export const DELETE_KIND_LABEL: Record<RecordDeleteKind, string> = {
  company: "company",
  vault: "document",
  template: "template",
  partial: "partial",
};
