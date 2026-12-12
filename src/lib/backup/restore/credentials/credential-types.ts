import type { BackupRow } from "../restore-types";

// The live rows of one model, by id, with only the credential and link-state columns.
export type LiveRows = Map<string, Record<string, unknown>>;
export type LiveCredentials = Map<string, LiveRows>;

// What carrying the live state did: carried = rows that took the live state (a revoked, cancelled, expired or replaced link,
// a rotated secret), voided = rows that do not exist now and came back expired, revoked or disabled.
export interface CredentialCounts {
  carried: number;
  voided: number;
}

// What a restore reports about credentials: the carry counts plus how many rows of the never-deleted models (agent tokens,
// tool switches, the Score connection) were added back from the backup, revoked, off or disconnected.
export interface CredentialSummary extends CredentialCounts {
  keptAdded: number;
}

// The whole backup and the whole live capture, for a carry step that depends on another model's rows.
export interface CarryContext {
  rows: Record<string, BackupRow[]>;
  live: LiveCredentials;
}

// One model's carry step: changes the backup rows in place and counts them.
export type CarryRows = (rows: BackupRow[], live: LiveRows, nowIso: string, userId: string | null, all: CarryContext) => CredentialCounts;
