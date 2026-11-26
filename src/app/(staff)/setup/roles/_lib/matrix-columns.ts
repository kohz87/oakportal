// The five action columns, in order. The values are the Prisma enum names the grants are keyed by.
export const MATRIX_ACTIONS = [
  { action: "READ", label: "Read" },
  { action: "CREATE", label: "Create" },
  { action: "UPDATE", label: "Edit" },
  { action: "DELETE", label: "Delete" },
  { action: "APPROVE", label: "Approve" },
] as const;
