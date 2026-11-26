# Migration column mapping, part 6 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: ClientServiceDeadlineRule, BusinessCalendar, BusinessHoliday, ServiceCycle, DeadlineOccurrence, CompanyFinancialPeriod, EsigningEnvelope, EsigningEnvelopeDocument, EsigningEnvelopeRecipient, EsigningDocumentFieldDefinition, EsigningDocumentFieldValue, EsigningEnvelopeEvent.

### Step 72. ClientServiceDeadlineRule → ClientServiceDeadlineRule

Oakcloud table `client_service_deadline_rules`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| client_service_id | String | clientServiceId | T1 copy |
| rule_id | String | ruleId | T1 copy |
| enabled | Boolean | enabled | T1 copy |
| parameter_values | Json | parameterValues | T1 copy |
| parameter_provenance | Json | parameterProvenance | T1 copy |
| schedule_entries | Json | scheduleEntries | T1 copy |
| last_evaluated_version_id | String? | lastEvaluatedVersionId | T1 copy |
| applicability_state | DeadlineApplicabilityState | applicabilityState | T1 copy (enum kept) |
| applicability_reason | String? | applicabilityReason | T1 copy |
| config_hash | String? | configHash | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| updated_by_id | String? | updatedById | T1 copy |

### Step 73. BusinessCalendar → BusinessCalendar

Oakcloud table `business_calendars`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| name | String | name | T1 copy |
| jurisdiction_code | String | jurisdictionCode | T1 copy |
| time_zone | String | timeZone | T1 copy |
| weekend_days | Int[] | weekendDays | T1 copy |
| revision | Int | revision | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| archived_at | DateTime? | archivedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 74. BusinessHoliday → BusinessHoliday

Oakcloud table `business_holidays`. Treatment: **COPY**. date is @db.Date.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| calendar_id | String | calendarId | T1 copy |
| date | DateTime | date | T5 date-only at SG calendar day |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| source_type | BusinessHolidaySourceType | sourceType | T1 copy (enum kept) |
| source_provider | PublicHolidayProvider? | sourceProvider | T1 copy (enum kept) |
| source_dataset_id | String? | sourceDatasetId | T1 copy |
| source_record_key | String? | sourceRecordKey | T1 copy |
| source_data_as_of | String? | sourceDataAsOf | T1 copy |
| source_imported_at | DateTime? | sourceImportedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 75. ServiceCycle → ServiceCycle

Oakcloud table `service_cycles`. Treatment: **COPY**. periodStart/periodEnd are @db.Date.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| ownership_scope | DeadlineOwnershipScope | ownershipScope | T1 copy (enum kept) |
| client_service_id | String? | clientServiceId | T1 copy |
| obligation_code | String? | obligationCode | T1 copy |
| obligation_period_key | String? | obligationPeriodKey | T1 copy |
| rule_id | String | ruleId | T1 copy |
| rule_version_id | String | ruleVersionId | T1 copy |
| business_calendar_id | String? | businessCalendarId | T1 copy |
| business_calendar_revision | Int? | businessCalendarRevision | T1 copy |
| period_key | String | periodKey | T1 copy |
| period_start | DateTime | periodStart | T5 date-only at SG calendar day |
| period_end | DateTime | periodEnd | T5 date-only at SG calendar day |
| generation_key | String | generationKey | T1 copy |
| origin | ServiceCycleOrigin | origin | T1 copy (enum kept) |
| recurrence_anchor | Json | recurrenceAnchor | T1 copy |
| source_snapshot | Json | sourceSnapshot | T1 copy |
| evaluation_hash | String | evaluationHash | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 76. DeadlineOccurrence → DeadlineOccurrence

Oakcloud table `deadline_occurrences`. Treatment: **COPY**. Completion notes become closedProofNote with the 'Migrated from Oakcloud' prefix (deadline rule). Date-only columns are @db.Date.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| ownership_scope | DeadlineOwnershipScope | ownershipScope | T1 copy (enum kept) |
| client_service_id | String? | clientServiceId | T1 copy |
| obligation_code | String? | obligationCode | T1 copy |
| obligation_period_key | String? | obligationPeriodKey | T1 copy |
| financial_period_start | DateTime? | financialPeriodStart | T5 date-only at SG calendar day |
| financial_period_end | DateTime? | financialPeriodEnd | T5 date-only at SG calendar day |
| year_of_assessment | Int? | yearOfAssessment | T1 copy |
| period_provisional | Boolean | periodProvisional | T1 copy |
| filing_responsibility | FilingResponsibility? | filingResponsibility | T1 copy (enum kept) |
| responsibility_source | ResponsibilitySource? | responsibilitySource | T1 copy (enum kept) |
| delivery_client_service_id | String? | deliveryClientServiceId | T1 copy |
| filing_provider_name | String? | filingProviderName | T1 copy |
| responsibility_confirmed_at | DateTime? | responsibilityConfirmedAt | T1 copy |
| responsibility_confirmed_by_id | String? | responsibilityConfirmedById | T1 copy |
| monitoring_owner_id | String? | monitoringOwnerId | T1 copy |
| coverage_timing | String? | coverageTiming | T1 copy |
| filing_status_unconfirmed | Boolean | filingStatusUnconfirmed | T1 copy |
| cycle_id | String | cycleId | T1 copy |
| rule_version_id | String | ruleVersionId | T1 copy |
| milestone_key | String | milestoneKey | T1 copy |
| schedule_entry_key | String | scheduleEntryKey | T1 copy |
| deadline_type | DeadlineType | deadlineType | T1 copy (enum kept) |
| calculated_due_date | DateTime | calculatedDueDate | T5 date-only at SG calendar day |
| operative_due_date | DateTime | operativeDueDate | T5 date-only at SG calendar day |
| date_overridden | Boolean | dateOverridden | T1 copy |
| date_override | DateTime? | dateOverride | T5 date-only at SG calendar day |
| date_override_reason | String? | dateOverrideReason | T1 copy |
| date_overridden_by_id | String? | dateOverriddenById | T1 copy |
| date_overridden_at | DateTime? | dateOverriddenAt | T1 copy |
| status | DeadlineOccurrenceStatus | status | T1 copy (enum kept) |
| completed_at | DateTime? | completedAt | T1 copy |
| completed_by_id | String? | completedById | T1 copy |
| waived_at | DateTime? | waivedAt | T1 copy |
| waived_by_id | String? | waivedById | T1 copy |
| waiver_reason | String? | waiverReason | T1 copy |
| cancelled_at | DateTime? | cancelledAt | T1 copy |
| cancelled_by_id | String? | cancelledById | T1 copy |
| cancellation_reason | String? | cancellationReason | T1 copy |
| notes | String? | DeadlineOccurrence.closedProofNote | completed rows: 'Migrated from Oakcloud: ' + notes; open rows keep notes |
| origin | ServiceCycleOrigin | origin | T1 copy (enum kept) |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `notes`, `closedProofFileId`.

### Step 77. CompanyFinancialPeriod → CompanyFinancialPeriod

Oakcloud table `company_financial_periods`. Treatment: **COPY**. FY/YA keys kept for the mapping, as decided in Phase 2.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| period_start | DateTime | periodStart | T5 date-only at SG calendar day |
| period_end | DateTime | periodEnd | T5 date-only at SG calendar day |
| years_of_assessment | Int[] | yearsOfAssessment | T1 copy |
| provenance | FinancialPeriodProvenance | provenance | T1 copy (enum kept) |
| confirmed_at | DateTime? | confirmedAt | T1 copy |
| confirmed_by_id | String? | confirmedById | T1 copy |
| notes | String? | notes | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 78. EsigningEnvelope → EsigningEnvelope

Oakcloud table `esigning_envelopes`. Treatment: **COPY**. Envelope status and certificate ids kept.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| createdById | String | createdById | T1 copy |
| title | String | title | T1 copy |
| emailSubject | String? | emailSubject | T1 copy |
| message | String? | message | T1 copy |
| completion_copy_emails | String[] | completionCopyEmails | T1 copy |
| status | EsigningEnvelopeStatus | status | T1 copy (enum kept) |
| signingOrder | EsigningSigningOrder | signingOrder | T1 copy (enum kept) |
| expiresAt | DateTime? | expiresAt | T1 copy |
| reminderFrequencyDays | Int? | reminderFrequencyDays | T1 copy |
| reminderStartDays | Int? | reminderStartDays | T1 copy |
| expiryWarningDays | Int? | expiryWarningDays | T1 copy |
| companyId | String? | companyId | T1 copy |
| certificateId | String | certificateId | T1 copy |
| completedAt | DateTime? | completedAt | T1 copy |
| voidedAt | DateTime? | voidedAt | T1 copy |
| voidReason | String? | voidReason | T1 copy |
| pdfGenerationStatus | EsigningPdfGenerationStatus? | pdfGenerationStatus | T1 copy (enum kept) |
| pdfGenerationAttempts | Int | pdfGenerationAttempts | T1 copy |
| pdfGenerationClaimedAt | DateTime? | pdfGenerationClaimedAt | T1 copy |
| pdfGenerationClaimId | String? | pdfGenerationClaimId | T1 copy |
| pdfGenerationError | String? | pdfGenerationError | T1 copy |
| currentArtifactVersion | Int? | currentArtifactVersion | T1 copy |
| autoFilingStatus | EsigningPostCompletionStatus | autoFilingStatus | T1 copy (enum kept) |
| autoFilingAttempts | Int | autoFilingAttempts | T1 copy |
| autoFilingAvailableAt | DateTime? | autoFilingAvailableAt | T1 copy |
| autoFilingClaimedAt | DateTime? | autoFilingClaimedAt | T1 copy |
| autoFilingLeaseExpiresAt | DateTime? | autoFilingLeaseExpiresAt | T1 copy |
| autoFilingClaimToken | String? | autoFilingClaimToken | T1 copy |
| autoFilingError | String? | autoFilingError | T1 copy |
| consentVersion | String | consentVersion | T1 copy |
| consentDisclosureSnapshot | Json? | consentDisclosureSnapshot | T1 copy |
| metadata | Json? | metadata | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| deletedAt | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `deliveryMethod`, `reminderMaxCount`, `notifySignersOnCompletion`, `copyCcOnCompletion`, `attachCertificate`, `saveToSharePoint`.

### Step 79. EsigningEnvelopeDocument → EsigningEnvelopeDocument

Oakcloud table `esigning_envelope_documents`. Treatment: **COPY**. storagePath -> StoredFile (T6). signedStoragePath -> EsigningIssuedArtifact (SIGNED_DOCUMENT). originalHash kept only if Oakcloud used SHA-256 (see rules).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| envelopeId | String | envelopeId | T1 copy |
| fileName | String | fileName | T1 copy |
| originalFileName | String? | originalFileName | T1 copy |
| storagePath | String | EsigningEnvelopeDocument.storedFileId | T6 |
| signedStoragePath | String? | EsigningIssuedArtifact (kind SIGNED_DOCUMENT) | T6: signed copy becomes an issued artifact |
| originalHash | String | originalHash | T1 copy |
| signedHash | String? | EsigningIssuedArtifact.sha256 | T10: recomputed from the copied bytes |
| pageCount | Int | pageCount | T1 copy |
| sortOrder | Int | sortOrder | T1 copy |
| fileSize | Int | fileSize | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| generated_document_id | String? | generatedDocumentId | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `sourceKind`, `visibility`, `vaultDocumentId`, `sharePointDriveId`, `sharePointItemId`.

### Step 80. EsigningEnvelopeRecipient → EsigningEnvelopeRecipient

Oakcloud table `esigning_envelope_recipients`. Treatment: **COPY**. accessTokenHash kept if SHA-256 (verify with fixture). Oakcloud keeps no encrypted token, so accessTokenEncrypted is null and staff cannot copy the old link; the hash lookup still works. accessCodeHash is carried if the algorithm matches.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| envelopeId | String | envelopeId | T1 copy |
| type | EsigningRecipientType | type | T1 copy (enum kept) |
| name | String | name | T1 copy |
| email | String? | email | T1 copy |
| signingOrder | Int? | signingOrder | T1 copy |
| status | EsigningRecipientStatus | status | T1 copy (enum kept) |
| accessMode | EsigningRecipientAccessMode | accessMode | T1 copy (enum kept) |
| accessTokenHash | String? | accessTokenHash | T1 copy |
| sessionVersion | Int | sessionVersion | T1 copy |
| accessCodeHash | String? | accessCodeHash | T1 copy |
| consentedAt | DateTime? | consentedAt | T1 copy |
| consentIp | String? | consentIp | T1 copy |
| consentUserAgent | String? | consentUserAgent | T1 copy |
| signedAt | DateTime? | signedAt | T1 copy |
| viewedAt | DateTime? | viewedAt | T1 copy |
| declinedAt | DateTime? | declinedAt | T1 copy |
| declineReason | String? | declineReason | T1 copy |
| signedIp | String? | signedIp | T1 copy |
| signedUserAgent | String? | signedUserAgent | T1 copy |
| lastReminderAt | DateTime? | lastReminderAt | T1 copy |
| colorTag | String | colorTag | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `contactId`, `officerId`, `role`, `address`, `requiresAccessCode`, `removedAt`, `signingGroup`, `accessTokenEncrypted`, `accessCodeExpiresAt`, `accessCodeAttempts`.

### Step 81. EsigningDocumentFieldDefinition → EsigningDocumentFieldDefinition

Oakcloud table `esigning_document_field_definitions`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| envelopeId | String | envelopeId | T1 copy |
| documentId | String | documentId | T1 copy |
| recipientId | String | recipientId | T1 copy |
| type | EsigningFieldType | type | T1 copy (enum kept) |
| pageNumber | Int | pageNumber | T1 copy |
| xPercent | Float | xPercent | T1 copy |
| yPercent | Float | yPercent | T1 copy |
| widthPercent | Float | widthPercent | T1 copy |
| heightPercent | Float | heightPercent | T1 copy |
| required | Boolean | required | T1 copy |
| label | String? | label | T1 copy |
| placeholder | String? | placeholder | T1 copy |
| sortOrder | Int | sortOrder | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

### Step 82. EsigningDocumentFieldValue → EsigningDocumentFieldValue

Oakcloud table `esigning_document_field_values`. Treatment: **COPY**. signatureStoragePath -> signatureFileId (T6).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| fieldDefinitionId | String | fieldDefinitionId | T1 copy |
| recipientId | String | recipientId | T1 copy |
| value | String? | value | T1 copy |
| signatureStoragePath | String? | EsigningDocumentFieldValue.signatureFileId | T6 |
| revision | Int | revision | T1 copy |
| filledAt | DateTime? | filledAt | T1 copy |
| finalizedAt | DateTime? | finalizedAt | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `signedAt`.

### Step 83. EsigningEnvelopeEvent → EsigningEnvelopeEvent

Oakcloud table `esigning_envelope_events`. Treatment: **COPY**. Events are never deleted, so the full trail is copied. Oakcloud's event values are a subset of Oakportal's.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| envelopeId | String | envelopeId | T1 copy |
| recipientId | String? | recipientId | T1 copy |
| action | EsigningEnvelopeEventAction | action | T7 enum map (see rules) |
| ipAddress | String? | ipAddress | T1 copy |
| userAgent | String? | userAgent | T1 copy |
| metadata | Json? | metadata | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |

