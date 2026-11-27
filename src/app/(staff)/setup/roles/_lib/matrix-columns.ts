// The id the permission form carries, so the card header's Save changes button can submit it.
export const ROLE_FORM_ID = "role-permissions-form";

// The five action columns, in order. The values are the Prisma enum names the grants are keyed by.
export const MATRIX_ACTIONS = [
  { action: "READ", label: "Read" },
  { action: "CREATE", label: "Create" },
  { action: "UPDATE", label: "Edit" },
  { action: "DELETE", label: "Delete" },
  { action: "APPROVE", label: "Approve" },
] as const;
