import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";

// What the public form page shows, decided on the server before any markup is written.
export interface PublicFormPageForm {
  publicId: string;
  title: string;
  description: string | null;
  canSave: boolean;
  fields: PublicFormField[];
  answers: Record<string, unknown>;
  storedFiles: DraftUpload[];
  draftToken: string | null;
  linkToken: string | null;
  /** One-time token of this render, posted with the form so a double tap is stored once. */
  submitToken: string;
  notice: FormNoticeCode | null;
  /** One plain line per question that still needs fixing, keyed by question key. Empty unless the page follows a failed submit. */
  fieldErrors: Record<string, string>;
  resumeUrl: string | null;
  /** The ID number questions for which the draft really holds an ID (so a blank input keeps it). */
  storedIdKeys: string[];
}

export type FormPageState =
  | { kind: "hidden" }
  | { kind: "closed"; title: string }
  | { kind: "thanks"; title: string }
  | { kind: "link-invalid"; title: string }
  | { kind: "form"; form: PublicFormPageForm };
