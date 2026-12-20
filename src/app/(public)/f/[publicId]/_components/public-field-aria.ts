// What a control needs to name itself and say what is wrong: an accessible name when its label is hidden, a pointer to
// every line that explains it (hint, help, ID note, error), and focus when it is the first wrong question on the page.
export interface PublicFieldAria {
  "aria-label"?: string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
  autoFocus?: true;
}

export interface PublicFieldAriaInput {
  error: string | null;
  focus: boolean;
  /** The hint line under the label exists. */
  hint?: boolean;
  /** The help tooltip exists. */
  tip?: boolean;
  /** The ID-number note exists. */
  note?: boolean;
  /** The name to give the control when no label is shown (null when the label is on the page). */
  name?: string | null;
}

// The attributes for one question. The describedby list is in reading order: hint, help, note, error.
export function publicFieldAria(id: string, input: PublicFieldAriaInput): PublicFieldAria {
  const parts = [input.hint ? id + "-hint" : null, input.tip ? id + "-help" : null, input.note ? id + "-note" : null, input.error ? id + "-error" : null].filter(
    (part): part is string => part !== null,
  );
  return {
    ...(input.name ? { "aria-label": input.name } : {}),
    ...(input.error ? { "aria-invalid": true as const } : {}),
    ...(parts.length > 0 ? { "aria-describedby": parts.join(" ") } : {}),
    ...(input.error && input.focus ? { autoFocus: true as const } : {}),
  };
}
