import type { ActionState } from "./action-result";

// The line under a form: the first field message, else the form-level message. Empty when there is no error.
export function FormError({ state }: { state: ActionState }) {
  const message = state && !state.ok ? (Object.values(state.fieldErrors).flat()[0] ?? state.error) : "";
  return <p className="form-error full" role="alert">{message}</p>;
}
