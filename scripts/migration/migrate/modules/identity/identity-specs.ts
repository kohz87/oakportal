import { SOURCE_IDENTITY } from "../../source-map/source-identity";
import type { TableSpec } from "../../engine/types";

// Users are global: an existing account with the same email is kept as it is and only linked to this workspace.
export const IDENTITY_SPECS: TableSpec[] = [
  {
    target: "User",
    source: "User",
    map: SOURCE_IDENTITY,
    scope: "tenant",
    keyFields: ["email"],
    onExisting: "keep",
    // Bcrypt and Argon2id hashes are copied unchanged (D-01); sessions and reset tokens are not (R11, R19).
    drop: ["passwordResetToken", "passwordResetExpires", "passwordChangedAt"],
    rules: [
      { to: "email", transform: (v) => String(v).trim().toLowerCase() },
      { to: "name", transform: (_v, row) => nameOf(row) },
      { to: "status", transform: (_v, row) => (row.isActive === false ? "DISABLED" : "ACTIVE") },
    ],
    skip: (row) => (typeof row.email === "string" && row.email.includes("@") ? null : "user has no usable email"),
  },
];

function nameOf(row: Record<string, unknown>): string {
  const joined = [row.firstName, row.lastName].filter((p) => typeof p === "string" && p.trim() !== "").join(" ").trim();
  return joined || String(row.name ?? "").trim() || String(row.email);
}
