// Maps audit rows to the four history kinds. Precedence: agent, then sign, then docs, then change.
export const AUDIT_KINDS = ["change", "docs", "sign", "agent"] as const;
export type AuditKind = (typeof AUDIT_KINDS)[number];

export const AGENT_CHANNELS = ["MCP", "SCORE"] as const;
// Exact-start prefixes only: SIGN_IN and SIGN_OUT (sign-in audit) are not e-signing.
export const SIGN_ACTION_PREFIXES = ["SIGNED", "SIGNING", "SIGNATURE", "ENVELOPE", "ESIGN", "DECLINED", "VOIDED"] as const;
export const DOCS_ACTION_PREFIXES = ["DOCUMENT", "FILE", "VAULT", "GENERATE", "UPLOAD", "TEMPLATE"] as const;
