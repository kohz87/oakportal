import { SOURCE_FORMS } from "../../source-map/source-forms";
import { SOURCE_FORMS_MORE } from "../../source-map/source-forms-more";
import type { TableSpec } from "../../engine/types";
import { shapeFormSubmissionRows } from "../../rules/shape-form-submission-rows";
import { shapeFormUploadRows } from "../../rules/shape-form-upload-rows";
import { migratedId } from "../../transform/storage-id";

// Forms and their responses. Public form links are new (Oakcloud had slugs): each form gets a fresh public id.
// A list is copied before the questions linked to it (a question whose list is not there yet is skipped).
// Drafts and personal contact links are not copied: Oakportal needs link tokens that Oakcloud never had, and a half-filled
// draft is not worth a made-up link. URL health rows are copied as they are.
export const FORMS_SPECS: TableSpec[] = [
  {
    target: "Form",
    source: "Form",
    map: SOURCE_FORMS,
    scope: "tenant",
    rules: [{ to: "publicId", transform: (_v, row, ctx) => migratedId(ctx.workspaceId, "form:" + String(row.id)) }],
  },
  { target: "FormOptionPreset", source: "FormOptionPreset", map: SOURCE_FORMS, scope: "tenant" },
  { target: "FormField", source: "FormField", map: SOURCE_FORMS, scope: "all" },
  { target: "FormUrlHealth", source: "FormUrlHealth", map: SOURCE_FORMS_MORE, scope: "tenant" },
  { target: "FormSubmission", source: "FormSubmission", map: SOURCE_FORMS, scope: "tenant", shapeRows: shapeFormSubmissionRows },
  {
    target: "FormUpload",
    source: "FormUpload",
    map: SOURCE_FORMS,
    scope: "tenant",
    shapeRows: shapeFormUploadRows,
    files: [{ to: "fileId", key: "storageKey", name: "originalFileName", mime: "mimeType", mimeDefault: "application/octet-stream", required: true }],
  },
];
