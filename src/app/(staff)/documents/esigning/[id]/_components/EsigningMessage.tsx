import type { EsigningActionState } from "../_lib/esigning-action-state";

// The outcome line under a form: a short success note or the error.
export function EsigningMessage({ state }: { state: EsigningActionState }) {
  if (!state.ok) return <p className="foot-note" role="alert">{state.error}</p>;
  return state.message ? <p className="foot-note" role={state.warning ? "alert" : "status"}>{state.message}</p> : null;
}
