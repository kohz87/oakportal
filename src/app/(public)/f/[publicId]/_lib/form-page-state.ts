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
  notice: FormNoticeCode | null;
  resumeUrl: string | null;
}

export type FormPageState =
  | { kind: "hidden" }
  | { kind: "closed"; title: string }
  | { kind: "thanks"; title: string }
  | { kind: "link-invalid"; title: string }
  | { kind: "form"; form: PublicFormPageForm };
