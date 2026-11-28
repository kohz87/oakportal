import type { PermissionAction } from "@/generated/prisma/client";

// Shared by the public signing route tests (see sent-signing-envelope.ts and post-signing-form.ts).
export const SIGNING_ORIGIN = "https://sign.kopi.example";
export const SIGNING_GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];

// The route handlers take a token, and the file route also a document id (empty for the others).
export type PublicSigningRoute = (
  request: Request,
  context: { params: Promise<{ token: string; docId: string }> },
) => Promise<Response>;
