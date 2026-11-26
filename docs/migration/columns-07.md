# Migration column mapping, part 7 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: EsigningIssuedArtifact, EsigningSharePointFiling, EsigningEmailDelivery, EsigningEmailDeliveryAttempt, TaskPipeline, TaskPipelineVersion, TaskPipelineStage, Task, TaskStage, TaskStageChecklistItem, TaskStageOutcome, Form, FormField, FormOptionPreset, FormUrlHealth.

### Step 84. EsigningIssuedArtifact → EsigningIssuedArtifact

Oakcloud table `esigning_issued_artifacts`. Treatment: **COPY**. storagePath -> StoredFile (T6). blake3 -> sourceDigests.blake3 and sha256 recomputed from the copied bytes (T10).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| envelopeId | String | envelopeId | T1 copy |
| documentId | String? | documentId | T1 copy |
| version | Int | version | T1 copy |
| kind | EsigningIssuedArtifactKind | kind | T1 copy (enum kept) |
| storagePath | String | EsigningIssuedArtifact.storedFileId | T6 |
| blake3 | String | EsigningIssuedArtifact.sourceDigests.blake3 and sha256 | T10: sha256 recomputed; blake3 kept in sourceDigests |
| byteSize | Int? | byteSize | T1 copy |
| rendererVersion | Int | rendererVersion | T1 copy |
| sourceDigests | Json | sourceDigests | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |

### Step 85. EsigningSharePointFiling → EsigningSharePointFiling

Oakcloud table `esigning_sharepoint_filings`. Treatment: **COPY**. Filing status kept. Connector ids must match the migrated connector.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| envelope_id | String | envelopeId | T1 copy |
| envelope_document_id | String | envelopeDocumentId | T1 copy |
| company_id | String? | companyId | T1 copy |
| connector_id | String | connectorId | T1 copy |
| destination_kind | EsigningSharePointDestinationKind | destinationKind | T1 copy (enum kept) |
| routing_reason | EsigningSharePointRoutingReason | routingReason | T1 copy (enum kept) |
| template_id | String? | templateId | T1 copy |
| template_version | Int? | templateVersion | T1 copy |
| config_version | Int | configVersion | T1 copy |
| company_name_snapshot | String? | companyNameSnapshot | T1 copy |
| document_title_snapshot | String | documentTitleSnapshot | T1 copy |
| intended_company_drive_id | String? | intendedCompanyDriveId | T1 copy |
| intended_company_folder_id | String? | intendedCompanyFolderId | T1 copy |
| intended_relative_path | String? | intendedRelativePath | T1 copy |
| orphan_drive_id | String | orphanDriveId | T1 copy |
| orphan_folder_item_id | String | orphanFolderItemId | T1 copy |
| resolved_destination_drive_id | String? | resolvedDestinationDriveId | T1 copy |
| resolved_destination_id | String? | resolvedDestinationId | T1 copy |
| source_signed_hash | String? | sourceSignedHash | T1 copy |
| source_size | Int? | sourceSize | T1 copy |
| target_file_name | String? | targetFileName | T1 copy |
| uploaded_drive_id | String? | uploadedDriveId | T1 copy |
| uploaded_item_id | String? | uploadedItemId | T1 copy |
| uploaded_web_url | String? | uploadedWebUrl | T1 copy |
| uploaded_file_name | String? | uploadedFileName | T1 copy |
| status | EsigningSharePointFilingStatus | status | T1 copy (enum kept) |
| attempts | Int | attempts | T1 copy |
| available_at | DateTime | availableAt | T1 copy |
| claimed_at | DateTime? | claimedAt | T1 copy |
| lease_expires_at | DateTime? | leaseExpiresAt | T1 copy |
| claim_token | String? | claimToken | T1 copy |
| last_error_code | String? | lastErrorCode | T1 copy |
| last_error | String? | lastError | T1 copy |
| filed_at | DateTime? | filedAt | T1 copy |
| resolved_at | DateTime? | resolvedAt | T1 copy |
| resolved_by_id | String? | resolvedById | T1 copy |
| resolution_note | String? | resolutionNote | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 86. EsigningEmailDelivery → EsigningEmailDelivery

Oakcloud table `esigning_email_deliveries`. Treatment: **COPY**. Delivery history.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| envelopeId | String | envelopeId | T1 copy |
| recipientId | String? | recipientId | T1 copy |
| audience | EsigningEmailDeliveryAudience | audience | T1 copy (enum kept) |
| kind | EsigningEmailDeliveryKind | kind | T1 copy (enum kept) |
| targetKey | String | targetKey | T1 copy |
| toEmail | String | toEmail | T1 copy |
| subject | String | subject | T1 copy |
| status | EsigningEmailDeliveryStatus | status | T1 copy (enum kept) |
| attemptCount | Int | attemptCount | T1 copy |
| availableAt | DateTime | availableAt | T1 copy |
| claimedAt | DateTime? | claimedAt | T1 copy |
| leaseExpiresAt | DateTime? | leaseExpiresAt | T1 copy |
| claimToken | String? | claimToken | T1 copy |
| lastAttemptedAt | DateTime? | lastAttemptedAt | T1 copy |
| sentAt | DateTime? | sentAt | T1 copy |
| lastError | String? | lastError | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

### Step 87. EsigningEmailDeliveryAttempt → EsigningEmailDeliveryAttempt

Oakcloud table `esigning_email_delivery_attempts`. Treatment: **COPY**. Attempt history.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| deliveryId | String | deliveryId | T1 copy |
| toEmail | String | toEmail | T1 copy |
| subject | String | subject | T1 copy |
| succeeded | Boolean | succeeded | T1 copy |
| providerMessageId | String? | providerMessageId | T1 copy |
| error | String? | error | T1 copy |
| attemptedAt | DateTime | attemptedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 88. TaskPipeline → TaskPipeline

Oakcloud table `task_pipelines`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |
| deleted_reason | String? | deletedReason | T1 copy |

### Step 89. TaskPipelineVersion → TaskPipelineVersion

Oakcloud table `task_pipeline_versions`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| pipeline_id | String | pipelineId | T1 copy |
| version | Int | version | T1 copy |
| published_at | DateTime? | publishedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

### Step 90. TaskPipelineStage → TaskPipelineStage

Oakcloud table `task_pipeline_stages`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| version_id | String | versionId | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| position | Int | position | T1 copy |
| action_type | TaskStageActionType | actionType | T1 copy (enum kept) |
| icon | String | icon | T1 copy |
| is_required | Boolean | isRequired | T1 copy |
| action_config | Json? | actionConfig | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

### Step 91. Task → Task

Oakcloud table `tasks`. Treatment: **COPY**. ownerId kept as the assignee. Priority is new (defaults to Medium).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| pipeline_version_id | String | pipelineVersionId | T1 copy |
| company_id | String? | companyId | T1 copy |
| owner_id | String? | ownerId | T1 copy |
| title | String | title | T1 copy |
| description | String? | description | T1 copy |
| status | TaskStatus | status | T1 copy (enum kept) |
| due_date | DateTime? | dueDate | T5 date-only at SG calendar day |
| snapshot_locked_at | DateTime? | snapshotLockedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |
| deleted_reason | String? | deletedReason | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `deadlineOccurrenceId`, `priority`.

### Step 92. TaskStage → TaskStage

Oakcloud table `task_stages`. Treatment: **COPY**. Stage status kept. Waiting and Failed come from stage status.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| task_id | String | taskId | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| position | Int | position | T1 copy |
| action_type | TaskStageActionType | actionType | T1 copy (enum kept) |
| icon | String | icon | T1 copy |
| is_required | Boolean | isRequired | T1 copy |
| action_config | Json? | actionConfig | T1 copy |
| status | TaskStageStatus | status | T1 copy (enum kept) |
| assignee_id | String? | assigneeId | T1 copy |
| notes | String? | notes | T1 copy |
| skip_reason | String? | skipReason | T1 copy |
| started_at | DateTime? | startedAt | T1 copy |
| completed_at | DateTime? | completedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 93. TaskStageChecklistItem → TaskStageChecklistItem

Oakcloud table `task_stage_checklist_items`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| task_stage_id | String | taskStageId | T1 copy |
| label | String | label | T1 copy |
| position | Int | position | T1 copy |
| is_completed | Boolean | isCompleted | T1 copy |
| completed_at | DateTime? | completedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 94. TaskStageOutcome → TaskStageOutcome

Oakcloud table `task_stage_outcomes`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| task_stage_id | String | taskStageId | T1 copy |
| type | TaskStageOutcomeType | type | T1 copy (enum kept) |
| company_id | String? | companyId | T1 copy |
| generated_document_id | String? | generatedDocumentId | T1 copy |
| esigning_envelope_id | String? | esigningEnvelopeId | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 95. Form → Form

Oakcloud table `forms`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| title | String | title | T1 copy |
| description | String? | description | T1 copy |
| slug | String | slug | T1 copy |
| status | FormStatus | status | T1 copy (enum kept) |
| tags | String[] | tags | T1 copy |
| settings | Json? | settings | T1 copy |
| views_count | Int | viewsCount | T1 copy |
| submissions_count | Int | submissionsCount | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| updated_by_id | String? | updatedById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `publicId`.

### Step 96. FormField → FormField

Oakcloud table `form_fields`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| form_id | String | formId | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| option_preset_id | String? | optionPresetId | T1 copy |
| type | FormFieldType | type | T1 copy (enum kept) |
| label | String? | label | T1 copy |
| field_key | String | key | T1 copy |
| placeholder | String? | placeholder | T1 copy |
| subtext | String? | subtext | T1 copy |
| help_text | String? | helpText | T1 copy |
| input_type | String? | inputType | T1 copy |
| options | Json? | options | T1 copy |
| validation | Json? | validation | T1 copy |
| condition | Json? | condition | T1 copy |
| is_required | Boolean | isRequired | T1 copy |
| hide_label | Boolean | hideLabel | T1 copy |
| is_read_only | Boolean | isReadOnly | T1 copy |
| layout_width | Int | layoutWidth | T1 copy |
| position | Int | position | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 97. FormOptionPreset → FormOptionPreset

Oakcloud table `form_option_presets`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| name | String | name | T1 copy |
| normalized_key | String | normalizedKey | T1 copy |
| built_in_key | String? | builtInKey | T1 copy |
| is_protected | Boolean | isProtected | T1 copy |
| allow_csv_replace | Boolean | allowCsvReplace | T1 copy |
| options | Json | options | T1 copy |
| option_count | Int | optionCount | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| updated_by_id | String? | updatedById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 98. FormUrlHealth → FormUrlHealth

Oakcloud table `form_url_health`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| form_id | String | formId | T1 copy |
| field_key | String | fieldKey | T1 copy |
| checked_url | String | checkedUrl | T1 copy |
| url_fingerprint | String | urlFingerprint | T1 copy |
| classification | String | classification | T1 copy |
| last_http_status | Int? | lastHttpStatus | T1 copy |
| last_error_code | String? | lastErrorCode | T1 copy |
| last_error_message | String? | lastErrorMessage | T1 copy |
| consecutive_failures | Int | consecutiveFailures | T1 copy |
| last_checked_at | DateTime | lastCheckedAt | T1 copy |
| last_succeeded_at | DateTime? | lastSucceededAt | T1 copy |
| warning_activated_at | DateTime? | warningActivatedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

