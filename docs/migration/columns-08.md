# Migration column mapping, part 8 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: FormSubmission, FormDraft, FormUpload, ContactFormLink, ClientRequest.

### Step 99. FormSubmission → FormSubmission

Oakcloud table `form_submissions`. Treatment: **COPY**. ID numbers in answers are re-encrypted (T4) when the answer is stored as a plain value in Oakcloud. Public pages never show them back.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| form_id | String | formId | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| status | FormSubmissionStatus | status | T1 copy (enum kept) |
| respondent_name | String? | respondentName | T1 copy |
| respondent_email | String? | respondentEmail | T1 copy |
| answers | Json | answers | T1 copy |
| metadata | Json? | metadata | T1 copy |
| ai_review_status | String? | aiReviewStatus | T1 copy |
| has_unresolved_ai_warning | Boolean | hasUnresolvedAiWarning | T1 copy |
| submitted_at | DateTime | submittedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `companyId`.

### Step 100. FormDraft → FormDraft

Oakcloud table `form_drafts`. Treatment: **DROP** (not migrated): Oakportal needs a draft token and an encrypted copy that Oakcloud never kept, and a half-filled draft is not worth a made-up link. The notes below are kept for reference. Earlier note: accessTokenHash -> draftTokenHash (T10). code is dropped (resume code). Oakcloud keeps no encrypted copy, so draftTokenEncrypted is null and the respondent resumes through a re-issued link.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| code | String | — | drop: resume code; the token link replaces it |
| access_token_hash | String | FormDraft.draftTokenHash | T10: copy only if SHA-256 (verify); otherwise re-issue the resume link |
| form_id | String | formId | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| answers | Json | answers | T1 copy |
| metadata | Json? | metadata | T1 copy |
| expires_at | DateTime | expiresAt | T1 copy |
| last_saved_at | DateTime | lastSavedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `companyId`, `respondentName`, `respondentEmail`, `draftTokenEncrypted`, `contactLinkId`.

### Step 101. FormUpload → FormUpload

Oakcloud table `form_uploads`. Treatment: **COPY**. storageKey + fileName + mimeType + sizeBytes -> StoredFile (T6). fieldId -> fieldKey via FormField.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| form_id | String | formId | T1 copy |
| draft_id | String? | draftId | T1 copy |
| submission_id | String? | submissionId | T1 copy |
| field_id | String? | FormUpload.fieldKey | resolve the FormField key |
| storage_key | String | StoredFile (new row) -> FormUpload.fileId | T6 |
| file_name | String | StoredFile.name | T6 |
| original_file_name | String? | StoredFile.name | T6 (fallback when fileName is blank) |
| mime_type | String | StoredFile.mimeType | T6 |
| size_bytes | Int | StoredFile.sizeBytes | T6 |
| created_at | DateTime | createdAt | T1 copy |

### Step 102. ContactFormLink → ContactFormLink

Oakcloud table `contact_form_links`. Treatment: **DROP** (not migrated): Oakportal's model needs a token Oakcloud never had, and the link would point at nothing a person could use. Notes kept for reference. Earlier note: Oakcloud keeps no token for personal links, so tokenHash and tokenEncrypted are generated fresh. Links are not re-sent (D-10).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| contactId | String | contactId | T1 copy |
| formId | String | formId | T1 copy |
| submissionId | String | submissionId | T1 copy |
| personRowIndex | Int? | personRowIndex | T1 copy |
| personFingerprint | String | personFingerprint | T1 copy |
| linkedById | String | linkedById | T1 copy |
| linkedAt | DateTime | linkedAt | T1 copy |
| unlinkedAt | DateTime? | unlinkedAt | T1 copy |
| unlinkedById | String? | unlinkedById | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `tokenHash`, `tokenEncrypted`, `expiresAt`.

### Step 103. ClientRequest → ClientRequest

Oakcloud table `client_requests`. Treatment: **COPY**. Status values are identical. Oakcloud has no request items, so DocumentRequestItem rows are not created (D-10). Oakcloud has no request token, so publicTokenHash is generated fresh and no link is sent (D-10). dueDate is @db.Date.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| title | String | title | T1 copy |
| description | String? | description | T1 copy |
| due_date | DateTime? | dueDate | T5 date-only at SG calendar day |
| status | ClientRequestStatus | status | T1 copy (enum kept) |
| priority | RequestPriority | priority | T1 copy (enum kept) |
| created_by_id | String | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| resolved_by_id | String? | resolvedById | T1 copy |
| resolved_at | DateTime? | resolvedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `message`, `publicTokenHash`, `publicTokenEncrypted`, `tokenCreatedAt`, `remindersEnabled`, `reminderIntervalDays`, `nextReminderAt`, `lastReminderAt`, `sentAt`, `expiresAt`, `openedAt`, `cancelledAt`, `updatedAt`.

