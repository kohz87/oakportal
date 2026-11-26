// What every staff form action returns. Forms read error and fieldErrors; success may carry extra data.
export type ActionFailure = { ok: false; error: string; fieldErrors: Record<string, string[]> };

export type ActionResult<T extends object = object> = ({ ok: true } & T) | ActionFailure;

// The state a form holds: nothing yet, or the last result.
export type ActionState<T extends object = object> = ActionResult<T> | null;

// Form actions take the previous state and the submitted FormData (React useActionState).
export type FormAction = (state: ActionState, formData: FormData) => Promise<ActionResult>;
