import type { EntryIdState } from "@/server/forms/public/entry-id-state";
import type { ReceiptView } from "@/server/forms/public/receipt/receipt-view";
import type { FormNoticeCode } from "@/server/forms/public/form-notice-code";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PagingState } from "./build-form-page-view";
import type { ReviewSection } from "./build-review-sections";

/** What sits around a form's pages: the logo above the title (the firm's own, none when the form hides it, else the Oakportal mark) and the footer unless the form hides it. */
export interface PublicFormFrame {
  logo: "firm" | "none" | "product";
  showFooter: boolean;
  firmName: string;
}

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
  /** Where "Start again" goes, set only when this browser's own carried draft was filled in (not one opened from a link). */
  restartHref?: string | null;
  /** The day the saved link stops working, day-first (shown with the link). */
  resumeExpiresText: string | null;
  /** The ID number questions for which the draft really holds an ID (so a blank input keeps it). */
  storedIdKeys: string[];
  /** The form's own wording for its Submit button (a form with one page and no review step). */
  submitLabel?: string;
  /** Set when the form has more than one page or a review step: where the person is, and the buttons that go with it. */
  paging?: PagingState | null;
  /** The review step's answers, one section per page (only when paging.mode is "review"). */
  reviewSections?: ReviewSection[] | null;
  /** What sits around the form (the same frame the thank-you and closed pages carry). */
  frame?: PublicFormFrame;
  /** For each ID number question inside a repeating section: what the draft holds for each entry (never the ID). */
  entryIdState?: Record<string, EntryIdState[]>;
  /** The stamp of the saved ID numbers of each section, posted back so an out of date page cannot pair an ID with another person. */
  entryIdStamps?: Record<string, string>;
}

export type FormPageState =
  | { kind: "hidden" }
  | { kind: "closed"; title: string; frame: PublicFormFrame }
  | {
      kind: "thanks";
      title: string;
      frame: PublicFormFrame;
      /** The form's own title and message for the confirmation (or the plain words), with {reference} filled in. */
      heading: string;
      message: string;
      /** The reference and the two actions, or null when the link is missing, wrong or expired. */
      receipt: ReceiptView | null;
      /** A line about the last action (a copy sent or not). */
      notice: FormNoticeCode | null;
      /** Whether the link had a receipt that no longer works, so the page can say so. */
      expired: boolean;
    }
  | { kind: "link-invalid"; title: string }
  | { kind: "form"; form: PublicFormPageForm };
