import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows } from "../lib/insert-rows";
import { makeSamplePdf } from "../lib/make-sample-pdf";
import { writeFixtureUpload } from "../lib/write-fixture-upload";

/** A published intake form, three fields, two submissions and one uploaded placeholder file. */
export async function seedForms(client: Client): Promise<void> {
  const formId = fxid("form", 1);
  await insertRows(client, "forms", [{
    id: formId, tenant_id: TENANT_ID, title: "Client onboarding questionnaire (fixture)", description: "Made-up intake form",
    slug: "fx-onboarding", status: "PUBLISHED", tags: [], settings: {}, views_count: 12, submissions_count: 2,
    created_by_id: fxid("user", 2), updated_by_id: fxid("user", 2), created_at: NOW, updated_at: NOW, deleted_at: null,
  }]);

  await insertRows(client, "form_url_health", [{
    id: fxid("fuh", 1), tenant_id: TENANT_ID, form_id: formId, field_key: "website", checked_url: "https://kopilane.fixture.example/",
    url_fingerprint: "fixture-fingerprint-0001", classification: "BROKEN", last_http_status: 404, last_error_code: null, last_error_message: null,
    consecutive_failures: 2, last_checked_at: NOW, last_succeeded_at: null, warning_activated_at: NOW, created_at: NOW, updated_at: NOW,
  }]);

  const field = (n: number, key: string, label: string, type: string, required: boolean, inputType: string | null) => ({
    id: fxid("ff", n), form_id: formId, tenant_id: TENANT_ID, option_preset_id: null, type, label, field_key: key,
    placeholder: null, subtext: null, help_text: null, input_type: inputType, options: null, validation: null,
    condition: null, is_required: required, hide_label: false, is_read_only: false, layout_width: 100, position: n,
    created_at: NOW, updated_at: NOW,
  });
  await insertRows(client, "form_fields", [
    field(1, "full_name", "Full name", "SHORT_TEXT", true, "text"),
    field(2, "email", "Email", "SHORT_TEXT", true, "email"),
    field(3, "nric_copy", "Copy of NRIC or passport", "FILE_UPLOAD", true, null),
  ]);

  const uploadId = fxid("fu", 1);
  const storageKey = `${TENANT_ID}/forms/${formId}/uploads/${uploadId}.pdf`;
  const placeholder = await makeSamplePdf("Sample ID copy (fixture)", [["SAMPLE ONLY: not a real identity document."]]);
  await writeFixtureUpload(storageKey, placeholder);

  await insertRows(client, "form_submissions", [
    { id: fxid("fs", 1), form_id: formId, tenant_id: TENANT_ID, status: "COMPLETED", respondent_name: "Mei Ling Tan",
      respondent_email: "mei.ling.tan@fixture.example", answers: { full_name: "Mei Ling Tan", email: "mei.ling.tan@fixture.example", nric_copy: uploadId },
      metadata: {}, ai_review_status: null, has_unresolved_ai_warning: false, submitted_at: "2026-11-10 09:12:00",
      created_at: NOW, updated_at: NOW, deleted_at: null },
    { id: fxid("fs", 2), form_id: formId, tenant_id: TENANT_ID, status: "PARTIAL", respondent_name: "Priya Devi Raman",
      respondent_email: "priya.raman@fixture.example", answers: { full_name: "Priya Devi Raman", email: "priya.raman@fixture.example" },
      metadata: {}, ai_review_status: null, has_unresolved_ai_warning: false, submitted_at: "2026-11-12 18:40:00",
      created_at: NOW, updated_at: NOW, deleted_at: null },
  ]);

  await insertRows(client, "form_uploads", [{
    id: uploadId, tenant_id: TENANT_ID, form_id: formId, draft_id: null, submission_id: fxid("fs", 1), field_id: fxid("ff", 3),
    storage_key: storageKey, file_name: "nric-copy.pdf", original_file_name: "nric-copy.pdf", mime_type: "application/pdf",
    size_bytes: placeholder.length, created_at: NOW,
  }]);
}
