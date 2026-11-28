import type { EsigningActionState } from "./esigning-action-state";

// The starting state of an e-signing form. Its own file so client components do not pull in the server-side error mapping.
export const IDLE_ESIGNING_STATE: EsigningActionState = { ok: true };
