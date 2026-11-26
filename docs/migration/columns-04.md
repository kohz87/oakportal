# Migration column mapping, part 4 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: DocumentExtraction, DocumentTemplate, DocumentTemplatePreset, DocumentTemplatePresetItem, TemplatePartial, GeneratedDocument, DocumentSection, DocumentComment, DocumentDraft, DocumentGenerationBatch, DocumentGenerationBatchItem, ServiceFamily, ServiceVariant, ServiceVariantFeeTemplate.

### Step 44. DocumentExtraction → DocumentExtraction

Oakcloud table `document_extractions`. Treatment: **RENAME**. Oakcloud keeps every attempt. Oakportal keeps one row per extraction, so only the latest successful extraction per document is migrated. processingDocumentId -> documentId via ProcessingDocument.documentId.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| processing_document_id | String | DocumentExtraction.documentId | resolve via ProcessingDocument.documentId; latest successful extraction only |
| extraction_type | ExtractionType | — | drop: Oakportal has one extraction type |
| provider | String | provider | T1 copy |
| model | String | model | T1 copy |
| prompt_version | String | — | drop: pipeline internal |
| extraction_schema_version | String | — | drop: no Oakportal column: not carried over |
| input_fingerprint | String? | — | drop: no Oakportal column: not carried over |
| selector_version | String? | — | drop: no Oakportal column: not carried over |
| raw_json | Json | DocumentExtraction.extractedFields | copy JSON |
| raw_text | String? | — | drop: pipeline internal |
| confidence_json | Json | — | drop: no Oakportal column: not carried over |
| evidence_json | Json? | — | drop: no Oakportal column: not carried over |
| overall_confidence | Float? | DocumentExtraction.confidence | copy |
| has_embedded_text | Boolean | — | drop: no Oakportal column: not carried over |
| text_acquisition_json | Json? | — | drop: no Oakportal column: not carried over |
| ocr_provider | String? | — | drop: no Oakportal column: not carried over |
| prompt_tokens | Int? | — | drop: usage counters |
| completion_tokens | Int? | — | drop: usage counters |
| tokens_used | Int? | — | drop: usage counters |
| latency_ms | Int? | — | drop: usage counters |
| provider_request_id | String? | — | drop: provider trace id |
| created_at | DateTime | createdAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`, `status`, `error`, `updatedAt`, `completedAt`.

### Step 45. DocumentTemplate → DocumentTemplate

Oakcloud table `document_templates`. Treatment: **COPY**. contentJson and placeholders kept.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| category | DocumentTemplateCategory | category | T1 copy (enum kept) |
| composition_type | DocumentTemplateCompositionType | compositionType | T1 copy (enum kept) |
| content | String | content | T1 copy |
| content_json | Json? | contentJson | T1 copy |
| placeholders | Json | placeholders | T1 copy |
| sharepoint_relative_folder_path | String? | sharePointRelativeFolderPath | T1 copy |
| resolution_preset | Json? | resolutionPreset | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| version | Int | version | T1 copy |
| created_by_id | String | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `pageSize`.

### Step 46. DocumentTemplatePreset → DocumentTemplatePreset

Oakcloud table `document_template_presets`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| name | String | name | T1 copy |
| normalized_name | String | normalizedName | T1 copy |
| version | Int | version | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| updated_by_id | String? | updatedById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 47. DocumentTemplatePresetItem → DocumentTemplatePresetItem

Oakcloud table `document_template_preset_items`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| preset_id | String | presetId | T1 copy |
| template_id | String | templateId | T1 copy |
| display_order | Int | displayOrder | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 48. TemplatePartial → TemplatePartial

Oakcloud table `template_partials`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| name | String | name | T1 copy |
| display_name | String? | displayName | T1 copy |
| header | String? | header | T1 copy |
| description | String? | description | T1 copy |
| content | String | content | T1 copy |
| content_json | Json? | contentJson | T1 copy |
| placeholders | Json | placeholders | T1 copy |
| category | TemplatePartialCategory | category | T1 copy (enum kept) |
| version | Int | version | T1 copy |
| created_by_id | String | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

### Step 49. GeneratedDocument → GeneratedDocument

Oakcloud table `generated_documents`. Treatment: **COPY**. Oakcloud keeps no generated files, so docxFileId and pdfFileId stay null and PDFs are rendered again when needed. Finalized documents keep their status.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| template_id | String? | templateId | T1 copy |
| template_version | Int? | templateVersion | T1 copy |
| revision | Int | revision | T1 copy |
| sharepoint_relative_folder_path_snapshot | String? | sharePointRelativeFolderPathSnapshot | T1 copy |
| company_id | String? | companyId | T1 copy |
| title | String | title | T1 copy |
| content | String | content | T1 copy |
| content_json | Json? | contentJson | T1 copy |
| status | GeneratedDocumentStatus | status | T1 copy (enum kept) |
| finalized_at | DateTime? | finalizedAt | T1 copy |
| finalized_by_id | String? | finalizedById | T1 copy |
| unfinalized_at | DateTime? | unfinalizedAt | T1 copy |
| signed_at | DateTime? | signedAt | T1 copy |
| use_letterhead | Boolean | useLetterhead | T1 copy |
| placeholder_data | Json? | placeholderData | T1 copy |
| metadata | Json? | metadata | T1 copy |
| created_by_id | String | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `docxFileId`, `pdfFileId`, `discardedBySystem`.

### Step 50. DocumentSection → DocumentSection

Oakcloud table `document_sections`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| document_id | String | documentId | T1 copy |
| title | String | title | T1 copy |
| anchor | String | anchor | T1 copy |
| order | Int | order | T1 copy |
| level | Int | level | T1 copy |
| page_break_before | Boolean | pageBreakBefore | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 51. DocumentComment → DocumentComment

Oakcloud table `document_comments`. Treatment: **COPY**. Comment threads. Parent ids kept.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| document_id | String | documentId | T1 copy |
| user_id | String? | userId | T1 copy |
| guest_name | String? | guestName | T1 copy |
| guest_email | String? | guestEmail | T1 copy |
| content | String | content | T1 copy |
| selection_start | Int? | selectionStart | T1 copy |
| selection_end | Int? | selectionEnd | T1 copy |
| selected_text | String? | selectedText | T1 copy |
| parent_id | String? | parentId | T1 copy |
| status | DocumentCommentStatus | status | T1 copy (enum kept) |
| resolved_by_id | String? | resolvedById | T1 copy |
| resolved_at | DateTime? | resolvedAt | T1 copy |
| hidden_at | DateTime? | hiddenAt | T1 copy |
| hidden_by_id | String? | hiddenById | T1 copy |
| hidden_reason | String? | hiddenReason | T1 copy |
| ip_address | String? | ipAddress | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 52. DocumentDraft → DocumentDraft

Oakcloud table `document_drafts`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| document_id | String | documentId | T1 copy |
| user_id | String | userId | T1 copy |
| content | String | content | T1 copy |
| content_json | Json? | contentJson | T1 copy |
| metadata | Json? | metadata | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 53. DocumentGenerationBatch → DocumentGenerationBatch

Oakcloud table `document_generation_batches`. Treatment: **COPY**. Claim/lease fields are dropped (transient).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| primary_company_id | String? | primaryCompanyId | T1 copy |
| created_by_id | String | createdById | T1 copy |
| active_item_id | String? | activeItemId | T1 copy |
| current_stage | Int | currentStage | T1 copy |
| revision | Int | revision | T1 copy |
| status | DocumentGenerationBatchStatus | status | T7 enum map (see rules) |
| master_field_values | Json | masterFieldValues | T1 copy |
| task_context | Json? | taskContext | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

### Step 54. DocumentGenerationBatchItem → DocumentGenerationBatchItem

Oakcloud table `document_generation_batch_items`. Treatment: **COPY**. Claim/lease fields are dropped (transient).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| batch_id | String | batchId | T1 copy |
| template_id | String | templateId | T1 copy |
| generated_document_id | String | generatedDocumentId | T1 copy |
| template_version | Int | templateVersion | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| status | DocumentGenerationBatchItemStatus | status | T1 copy (enum kept) |
| configuration | Json | configuration | T1 copy |
| preview_content | String? | previewContent | T1 copy |
| edited_content | String? | editedContent | T1 copy |
| edited_content_json | Json? | editedContentJson | T1 copy |
| preview_fingerprint | String? | previewFingerprint | T1 copy |
| reviewed_fingerprint | String? | reviewedFingerprint | T1 copy |
| validation_diagnostics | Json? | validationDiagnostics | T1 copy |
| last_error | Json? | lastError | T1 copy |
| generation_attempt_id | String? | generationAttemptId | T1 copy |
| generation_claimed_at | DateTime? | generationClaimedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 55. ServiceFamily → ServiceFamily

Oakcloud table `service_families`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| code | String | code | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| display_color | String | displayColor | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

### Step 56. ServiceVariant → ServiceVariant

Oakcloud table `service_variants`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| family_id | String | familyId | T1 copy |
| sow_partial_id | String | sowPartialId | T1 copy |
| code | String | code | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| service_cadence | ServiceCadence | serviceCadence | T1 copy (enum kept) |
| custom_cadence_label | String? | customCadenceLabel | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| monitoring_profiles | MonitoringProfile[] | monitoringProfiles | T1 copy (enum kept) |
| version | Int | version | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

### Step 57. ServiceVariantFeeTemplate → ServiceVariantFeeTemplate

Oakcloud table `service_variant_fee_templates`. Treatment: **COPY**. defaultAmount -> defaultAmountCents (T3).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| variant_id | String | variantId | T1 copy |
| description | String | description | T1 copy |
| default_amount | Decimal? | ServiceVariantFeeTemplate.defaultAmountCents | T3 cents |
| currency | String | currency | T1 copy |
| billing_frequency | BillingFrequency | billingFrequency | T1 copy (enum kept) |
| custom_frequency_label | String? | customFrequencyLabel | T1 copy |
| billing_timing | BillingTiming | billingTiming | T1 copy (enum kept) |
| postpaid_trigger | String? | postpaidTrigger | T1 copy |
| tiered_pricing | Json? | tieredPricing | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

