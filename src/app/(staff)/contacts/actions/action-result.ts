// Result shape for contact server actions. Types only, so client components can import them.
export type ActionFailure = {
  ok: false;
  error: string;
  fieldErrors: Record<string, string[]>;
};

export type ActionResult<T extends object = Record<never, never>> = ({ ok: true } & T) | ActionFailure;

// Form actions take the previous state and the submitted FormData (React useActionState).
export type FormState = ActionResult | null;
export type FormAction = (state: FormState, formData: FormData) => Promise<ActionResult>;
