# Migration column mapping, part 3 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: ContactDuplicateDecision, ContactMergeOperation, AcraEntity, AcraSyncState, Communication, Document, DocumentTag, ProcessingDocument, ProcessingDocumentTag, DocumentLink, DuplicateDecision, DocumentPage, DocumentDerivedFile, DocumentStateEvent.

### Step 30. ContactDuplicateDecision → ContactDuplicateDecision

Oakcloud table `contact_duplicate_decisions`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| leftContactId | String | leftContactId | T1 copy |
| rightContactId | String | rightContactId | T1 copy |
| leftFingerprint | String | leftFingerprint | T1 copy |
| rightFingerprint | String | rightFingerprint | T1 copy |
| decision | String | decision | T1 copy |
| reason | String | reason | T1 copy |
| decidedById | String | decidedById | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

### Step 31. ContactMergeOperation → ContactMergeOperation

Oakcloud table `contact_merge_operations`. Treatment: **COPY**. Merge history. Both contact ids must already exist (they are kept).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| idempotencyKey | String | idempotencyKey | T1 copy |
| masterContactId | String | masterContactId | T1 copy |
| masterSnapshot | Json | masterSnapshot | T1 copy |
| sourceContactIds | String[] | sourceContactIds | T1 copy |
| sourceSnapshots | Json | sourceSnapshots | T1 copy |
| fingerprints | Json | fingerprints | T1 copy |
| fieldDecisions | Json | fieldDecisions | T1 copy |
| movedRecordCounts | Json | movedRecordCounts | T1 copy |
| matchingReasons | Json | matchingReasons | T1 copy |
| approvedById | String | approvedById | T1 copy |
| approvedAt | DateTime | approvedAt | T1 copy |

### Step 32. AcraEntity → AcraEntity

Oakcloud table `acra_entity`. Treatment: **COPY**. ACRA cache. Re-syncable. The mapping is kept for a database copy, but Oakcloud backup files do not contain this table, so an imported workspace starts with an empty register and waits for its first Sync now.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| uen | String | uen | T1 copy |
| entity_name | String | entityName | T1 copy |
| entity_status | String | entityStatus | T1 copy |
| entity_type | String | entityType | T1 copy |
| company_type_description | String? | companyTypeDescription | T1 copy |
| registration_incorporate_date | String? | registrationIncorporateDate | T1 copy |
| block | String? | block | T1 copy |
| street_name | String? | streetName | T1 copy |
| level_no | String? | levelNo | T1 copy |
| unit_no | String? | unitNo | T1 copy |
| building_name | String? | buildingName | T1 copy |
| postal_code | String? | postalCode | T1 copy |
| address | String? | address | T1 copy |
| account_due_date | String? | accountDueDate | T1 copy |
| annual_return_date | String? | annualReturnDate | T1 copy |
| primary_ssic_code | String? | primarySsicCode | T1 copy |
| primary_ssic_description | String? | primarySsicDescription | T1 copy |
| secondary_ssic_code | String? | secondarySsicCode | T1 copy |
| secondary_ssic_description | String? | secondarySsicDescription | T1 copy |
| no_of_officers | String? | noOfOfficers | T1 copy |
| former_entity_name1 | String? | formerEntityName1 | T1 copy |
| uen_of_audit_firm1 | String? | uenOfAuditFirm1 | T1 copy |
| data_as_of | String | dataAsOf | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`, `syncRunId`.

### Step 33. AcraSyncState → AcraSyncState

Oakcloud table `acra_sync_state`. Treatment: **COPY**. Oakcloud backup files do not contain this table either, so an imported workspace has no completed sync until its first Sync now.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| collection_last_updated_at | String? | collectionLastUpdatedAt | T1 copy |
| entity_count | Int | entityCount | T1 copy |
| last_started_at | DateTime? | lastStartedAt | T1 copy |
| last_completed_at | DateTime? | lastCompletedAt | T1 copy |
| last_error | String? | lastError | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`, `lockRunId`, `lockHeartbeatAt`, `datasetCounts`, `refusedDrops`, `refusedCounts`, `smallerAccepted`.

### Step 34. Communication → Communication

Oakcloud table `communications`. Treatment: **COPY**. channel values kept; Oakportal adds CALL, MEETING and NOTE.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| client_request_id | String? | clientRequestId | T1 copy |
| direction | CommunicationDirection | direction | T1 copy (enum kept) |
| channel | CommunicationChannel | channel | T7 enum map (see rules) |
| subject | String? | subject | T1 copy |
| body | String | body | T1 copy |
| from_user_id | String? | fromUserId | T1 copy |
| from_client_user_id | String? | fromClientUserId | T1 copy |
| to_emails | String[] | toEmails | T1 copy |
| external_message_id | String? | externalMessageId | T1 copy |
| thread_id | String? | threadId | T1 copy |
| sent_at | DateTime? | sentAt | T1 copy |
| read_at | DateTime? | readAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

### Step 35. Document → Document

Oakcloud table `documents`. Treatment: **COPY**. storageKey + fileSize + mimeType -> one StoredFile (T6). fileId points at it. uploadedByName is taken from the user.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| companyId | String? | companyId | T1 copy |
| uploadedById | String | Document.uploadedById | copy; uploadedByName is filled from User.name |
| documentType | String | documentType | T1 copy |
| fileName | String | fileName | T1 copy |
| originalFileName | String | originalFileName | T1 copy |
| storage_key | String | StoredFile (new row) -> Document.fileId | T6 file: new StoredFile, bytes copied, sha256 computed |
| fileSize | Int | StoredFile.sizeBytes | T6 |
| mimeType | String | StoredFile.mimeType | T6; type sniffed from bytes on copy |
| extractedAt | DateTime? | extractedAt | T1 copy |
| extractionStatus | String? | extractionStatus | T1 copy |
| extractionError | String? | extractionError | T1 copy |
| extractedData | Json? | extractedData | T1 copy |
| version | Int | version | T1 copy |
| source_revision | Int | sourceRevision | T1 copy |
| isLatest | Boolean | isLatest | T1 copy |
| previousVersionId | String? | previousVersionId | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |
| deleted_reason | String? | deletedReason | T1 copy |
| deleted_by_id | String? | deletedById | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `category`, `subCategory`, `uploadedByName`.

### Step 36. DocumentTag → DocumentTag

Oakcloud table `document_tags`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String? | companyId | T1 copy |
| name | String | name | T1 copy |
| color | TagColor | color | T1 copy (enum kept) |
| description | String? | description | T1 copy |
| usage_count | Int | usageCount | T1 copy |
| last_used_at | DateTime? | lastUsedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| created_by_id | String | createdById | T1 copy |

### Step 37. ProcessingDocument → ProcessingDocument

Oakcloud table `processing_documents`. Treatment: **COPY**. Pipeline state and split containers are trimmed (see columns). Soft-deleted rows are skipped (no deletedAt in Oakportal).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| document_id | String | documentId | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| is_container | Boolean | — | drop: split containers are not ported (D-03) |
| parent_processing_doc_id | String? | — | drop: split containers (D-03) |
| page_from | Int? | — | drop: split containers (D-03) |
| page_to | Int? | — | drop: split containers (D-03) |
| page_count | Int? | pageCount | T1 copy |
| file_hash | String? | fileHash | T1 copy |
| perceptual_hash | String? | perceptualHash | T1 copy |
| is_encrypted_pdf | Boolean | isEncryptedPdf | T1 copy |
| is_password_protected | Boolean | isPasswordProtected | T1 copy |
| content_type_detected | String? | contentTypeDetected | T1 copy |
| pipeline_status | PipelineStatus | pipelineStatus | T1 copy (enum kept) |
| processing_priority | ProcessingPriority | processingPriority | T1 copy (enum kept) |
| sla_deadline | DateTime? | slaDeadline | T1 copy |
| last_error | Json? | lastError | T1 copy |
| error_count | Int | errorCount | T1 copy |
| first_error_at | DateTime? | firstErrorAt | T1 copy |
| can_retry | Boolean | canRetry | T1 copy |
| next_retry_at | DateTime? | nextRetryAt | T1 copy |
| dead_letter_at | DateTime? | deadLetterAt | T1 copy |
| duplicate_status | DuplicateStatus | duplicateStatus | T1 copy (enum kept) |
| duplicate_of_id | String? | duplicateOfId | T1 copy |
| duplicate_score | Float? | duplicateScore | T1 copy |
| duplicate_reason | String? | duplicateReason | T1 copy |
| root_document_id | String? | — | drop: split containers (D-03) |
| version | Int | — | drop: no Oakportal column |
| deleted_at | DateTime? | — | rows with a value are skipped |
| deleted_reason | String? | — | rows with a value are skipped |
| current_revision_id | String? | — | drop: revisions are GAP (D-07) |
| lock_version | Int | — | drop: transient edit lock |
| locked_by_id | String? | — | drop: transient edit lock |
| locked_at | DateTime? | — | drop: transient edit lock |
| lock_expires_at | DateTime? | — | drop: transient edit lock |
| upload_source | UploadSource | uploadSource | T1 copy (enum kept) |
| legal_hold | Boolean | legalHold | T1 copy |
| retention_until | DateTime? | retentionUntil | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 38. ProcessingDocumentTag → ProcessingDocumentTag

Oakcloud table `processing_document_tags`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| processing_document_id | String | processingDocumentId | T1 copy |
| tag_id | String | tagId | T1 copy |
| added_at | DateTime | addedAt | T1 copy |
| added_by_id | String | addedById | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 39. DocumentLink → DocumentLink

Oakcloud table `document_links`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| source_document_id | String | sourceDocumentId | T1 copy |
| target_document_id | String | targetDocumentId | T1 copy |
| link_type | DocumentLinkType | linkType | T1 copy (enum kept) |
| notes | String? | notes | T1 copy |
| linked_by_id | String | linkedById | T1 copy |
| linked_at | DateTime | linkedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 40. DuplicateDecision → DuplicateDecision

Oakcloud table `duplicate_decisions`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| processing_document_id | String | processingDocumentId | T1 copy |
| suspected_of_id | String | suspectedOfId | T1 copy |
| decision | DuplicateAction | decision | T1 copy (enum kept) |
| reason | String? | reason | T1 copy |
| decided_by_id | String | decidedById | T1 copy |
| decided_at | DateTime | decidedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 41. DocumentPage → DocumentPage

Oakcloud table `document_pages`. Treatment: **COPY**. storageKey -> imageFileId (T6, bytes copied). Page text and OCR JSON are kept.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| processing_document_id | String | processingDocumentId | T1 copy |
| page_number | Int | pageNumber | T1 copy |
| render_dpi | Int | renderDpi | T1 copy |
| storage_key | String | DocumentPage.imageFileId | T6 page image bytes copied (or left null to re-render with pdfjs; D-16) |
| image_fingerprint | String? | imageFingerprint | T1 copy |
| width_px | Int | widthPx | T1 copy |
| height_px | Int | heightPx | T1 copy |
| rotation_deg | Int | rotationDeg | T1 copy |
| ocr_provider | String? | ocrProvider | T1 copy |
| ocr_json | Json? | ocrJson | T1 copy |
| text_acquisition_decision | String? | textAcquisitionDecision | T1 copy |
| text_acquisition_signals | Json? | textAcquisitionSignals | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`, `text`.

### Step 42. DocumentDerivedFile → DocumentDerivedFile

Oakcloud table `document_derived_files`. Treatment: **COPY**. storageKey + mimeType + sizeBytes -> StoredFile (T6).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| processing_document_id | String | processingDocumentId | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| kind | DerivedFileKind | kind | T1 copy (enum kept) |
| storage_key | String | DocumentDerivedFile.fileId | T6 |
| mime_type | String | StoredFile.mimeType | T6 |
| size_bytes | Int? | StoredFile.sizeBytes | T6 |
| fingerprint | String? | fingerprint | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

### Step 43. DocumentStateEvent → DocumentStateEvent

Oakcloud table `document_state_events`. Treatment: **COPY**. Audit-style history of document state. Copied as-is.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| processing_document_id | String | processingDocumentId | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| event_type | String | eventType | T1 copy |
| from_state | String? | fromState | T1 copy |
| to_state | String? | toState | T1 copy |
| reason | String? | reason | T1 copy |
| metadata | Json? | metadata | T1 copy |
| actor_user_id | String? | actorUserId | T1 copy |
| actor_service_id | String? | actorServiceId | T1 copy |
| created_at | DateTime | createdAt | T1 copy |

