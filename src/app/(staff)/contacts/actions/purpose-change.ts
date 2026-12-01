import { CONTACT_PURPOSES } from "../_lib/contact-purposes";
import type { ContactFormValues } from "./read-contact-form";

export interface PurposeChange {
  /** Ticked now but not when the form opened. */
  add: string[];
  /** Ticked when the form opened but not now. */
  remove: string[];
  /** Every box ticked now: set on a main email or phone that changed or was promoted by this save. */
  all: string[];
  /** The purposes the form's boxes stand for; any other purpose on a detail is never touched. */
  managed: string[];
}

// The purposes the edit form toggled, and the full set it was saved with. Undefined for a form that did not send the saved ticks
// (an older page), or with both the email and the phone blank (the boxes are off then and post nothing, which is not a request to
// untick them), so nothing is touched.
export function purposeChange(values: ContactFormValues): PurposeChange | undefined {
  const saved = values.purposesSaved;
  if (!saved || (values.email === "" && values.phone === "")) return undefined;
  return {
    add: values.purposes.filter((purpose) => !saved.includes(purpose)),
    remove: saved.filter((purpose) => !values.purposes.includes(purpose)),
    all: values.purposes,
    managed: [...CONTACT_PURPOSES],
  };
}
