// What a control needs to mark itself as wrong: aria-invalid, a pointer to the message under it, and focus when it is
// the first wrong question on the page.
export interface PublicFieldAria {
  "aria-invalid"?: true;
  "aria-describedby"?: string;
  autoFocus?: true;
}

// The attributes for one question. Empty when it has no error.
export function publicFieldAria(id: string, error: string | null, focus: boolean): PublicFieldAria {
  if (!error) return {};
  return { "aria-invalid": true, "aria-describedby": id + "-error", ...(focus ? { autoFocus: true as const } : {}) };
}
