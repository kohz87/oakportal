# Migration column mapping, part 5 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: ServiceAgreement, ServiceAgreementEntity, ServiceAgreementItem, ServiceAgreementItemEntity, ServiceAgreementFeeLine, ClientService, ClientServiceFeeLine, BillingOccurrence, BillingCoverageIssue, DeadlineRule, DeadlineRuleVersion, DeadlineRuleParameterDefinition, DeadlineMilestoneTemplate, ServiceVariantDeadlineRule.

### Step 58. ServiceAgreement → ServiceAgreement

Oakcloud table `service_agreements`. Treatment: **COPY**. Activation queue fields are dropped (transient). Dates are @db.Date.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| generated_document_id | String | generatedDocumentId | T1 copy |
| primary_company_id | String | primaryCompanyId | T1 copy |
| authorized_representative_snapshots | Json | authorizedRepresentativeSnapshots | T1 copy |
| signer_contact_ids | Json | signerContactIds | T1 copy |
| agreement_date | DateTime | agreementDate | T5 date-only at SG calendar day |
| effective_date | DateTime? | effectiveDate | T5 date-only at SG calendar day |
| term_months | Int | termMonths | T1 copy |
| status | ServiceAgreementStatus | status | T1 copy (enum kept) |
| signed_at | DateTime? | signedAt | T1 copy |
| activated_at | DateTime? | activatedAt | T1 copy |
| activation_status | ServiceAgreementActivationStatus | activationStatus | T1 copy (enum kept) |
| activation_source | ServiceAgreementActivationSource? | activationSource | T1 copy (enum kept) |
| activation_attempt_count | Int | activationAttemptCount | T1 copy |
| activation_available_at | DateTime? | activationAvailableAt | T1 copy |
| activation_claimed_at | DateTime? | activationClaimedAt | T1 copy |
| activation_lease_expires_at | DateTime? | activationLeaseExpiresAt | T1 copy |
| activation_claim_token | String? | activationClaimToken | T1 copy |
| activation_last_error | String? | activationLastError | T1 copy |
| activation_requested_by_id | String? | activationRequestedById | T1 copy |
| activation_reason | String? | activationReason | T1 copy |
| cancelled_at | DateTime? | cancelledAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `signingEnvelopeId`.

### Step 59. ServiceAgreementEntity → ServiceAgreementEntity

Oakcloud table `service_agreement_entities`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| agreement_id | String | agreementId | T1 copy |
| company_id | String | companyId | T1 copy |
| name_snapshot | String | nameSnapshot | T1 copy |
| uen_snapshot | String | uenSnapshot | T1 copy |
| display_order | Int | displayOrder | T1 copy |

### Step 60. ServiceAgreementItem → ServiceAgreementItem

Oakcloud table `service_agreement_items`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| agreement_id | String | agreementId | T1 copy |
| service_variant_id | String | serviceVariantId | T1 copy |
| variant_version | Int | variantVersion | T1 copy |
| family_name_snapshot | String | familyNameSnapshot | T1 copy |
| variant_name_snapshot | String | variantNameSnapshot | T1 copy |
| service_cadence | ServiceCadence | serviceCadence | T1 copy (enum kept) |
| custom_cadence_label | String? | customCadenceLabel | T1 copy |
| sow_partial_id | String | sowPartialId | T1 copy |
| partial_version | Int | partialVersion | T1 copy |
| partial_content_snapshot | String | partialContentSnapshot | T1 copy |
| partial_placeholders_snapshot | Json | partialPlaceholdersSnapshot | T1 copy |
| partial_dependency_snapshot | Json | partialDependencySnapshot | T1 copy |
| start_date | DateTime | startDate | T5 date-only at SG calendar day |
| end_date | DateTime? | endDate | T5 date-only at SG calendar day |
| field_values | Json | fieldValues | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 61. ServiceAgreementItemEntity → ServiceAgreementItemEntity

Oakcloud table `service_agreement_item_entities`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| item_id | String | itemId | T1 copy |
| agreement_entity_id | String | agreementEntityId | T1 copy |

### Step 62. ServiceAgreementFeeLine → ServiceAgreementFeeLine

Oakcloud table `service_agreement_fee_lines`. Treatment: **COPY**. amount -> amountCents (T3).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| item_id | String | itemId | T1 copy |
| agreement_entity_id | String | agreementEntityId | T1 copy |
| description | String | description | T1 copy |
| amount | Decimal | ServiceAgreementFeeLine.amountCents | T3 cents |
| currency | String | currency | T1 copy |
| billing_frequency | BillingFrequency | billingFrequency | T1 copy (enum kept) |
| custom_frequency_label | String? | customFrequencyLabel | T1 copy |
| billing_start_date | DateTime? | billingStartDate | T5 date-only at SG calendar day |
| display_order | Int | displayOrder | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `billingTiming`, `postpaidTrigger`, `tieredPricing`, `isIncluded`.

### Step 63. ClientService → ClientService

Oakcloud table `client_services`. Treatment: **COPY**. Dates are @db.Date. billingDisposition is kept.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| source | ClientServiceSource | source | T1 copy (enum kept) |
| agreement_id | String? | agreementId | T1 copy |
| agreement_item_id | String? | agreementItemId | T1 copy |
| service_variant_id | String | serviceVariantId | T1 copy |
| family_name | String | familyName | T1 copy |
| service_name | String | serviceName | T1 copy |
| status | ClientServiceStatus | status | T1 copy (enum kept) |
| service_cadence | ServiceCadence | serviceCadence | T1 copy (enum kept) |
| custom_cadence_label | String? | customCadenceLabel | T1 copy |
| start_date | DateTime | startDate | T5 date-only at SG calendar day |
| end_date | DateTime? | endDate | T5 date-only at SG calendar day |
| field_values | Json | fieldValues | T1 copy |
| billing_disposition | BillingDisposition | billingDisposition | T1 copy (enum kept) |
| billing_not_required_reason | String? | billingNotRequiredReason | T1 copy |
| engagement_start_year_of_assessment | Int? | engagementStartYearOfAssessment | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |
| deleted_reason | String? | deletedReason | T1 copy |

### Step 64. ClientServiceFeeLine → ClientServiceFeeLine

Oakcloud table `client_service_fee_lines`. Treatment: **COPY**. amount -> amountCents (T3).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| client_service_id | String | clientServiceId | T1 copy |
| source_agreement_fee_line_id | String? | sourceAgreementFeeLineId | T1 copy |
| description | String | description | T1 copy |
| amount | Decimal | ClientServiceFeeLine.amountCents | T3 cents |
| currency | String | currency | T1 copy |
| billing_frequency | BillingFrequency | billingFrequency | T1 copy (enum kept) |
| custom_frequency_label | String? | customFrequencyLabel | T1 copy |
| billing_start_date | DateTime? | billingStartDate | T5 date-only at SG calendar day |
| schedule_config | Json? | scheduleConfig | T1 copy |
| billing_timing | BillingTiming | billingTiming | T1 copy (enum kept) |
| postpaid_trigger | String? | postpaidTrigger | T1 copy |
| tiered_pricing | Json? | tieredPricing | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |
| deleted_reason | String? | deletedReason | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `isIncluded`.

### Step 65. BillingOccurrence → BillingOccurrence

Oakcloud table `billing_occurrences`. Treatment: **COPY**. baseAmount/operativeAmount -> cents (T3). generationKey and scheduleEntryKey are mapped (billing rule). Date-only columns are @db.Date.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| client_service_id | String | clientServiceId | T1 copy |
| fee_line_id | String | feeLineId | T1 copy |
| billing_period_key | String | BillingOccurrence.billingPeriodKey | copy verbatim (formats match) |
| schedule_entry_key | String | BillingOccurrence.scheduleEntryKey | billing rule: 'default' -> ''; 'postpaid' kept |
| generation_key | String | BillingOccurrence.generationKey | billing rule: 'billing-v1-<hash>' -> 'schedule-<feeLineId>'; 'postpaid-<id>' kept |
| calculated_expected_date | DateTime | calculatedExpectedDate | T5 date-only at SG calendar day |
| operative_expected_date | DateTime | operativeExpectedDate | T5 date-only at SG calendar day |
| date_overridden | Boolean | dateOverridden | T1 copy |
| date_override_reason | String? | dateOverrideReason | T1 copy |
| date_overridden_at | DateTime? | dateOverriddenAt | T1 copy |
| date_overridden_by_id | String? | dateOverriddenById | T1 copy |
| base_amount | Decimal | BillingOccurrence.baseAmountCents | T3 cents |
| base_currency | String | baseCurrency | T1 copy |
| operative_amount | Decimal | BillingOccurrence.operativeAmountCents | T3 cents |
| operative_currency | String | operativeCurrency | T1 copy |
| quantity | Decimal? | quantity | T1 copy (Decimal kept) |
| value_overridden | Boolean | valueOverridden | T1 copy |
| value_override_reason | String? | valueOverrideReason | T1 copy |
| value_overridden_at | DateTime? | valueOverriddenAt | T1 copy |
| value_overridden_by_id | String? | valueOverriddenById | T1 copy |
| status | BillingOccurrenceStatus | status | T1 copy (enum kept) |
| billed_date | DateTime? | billedDate | T5 date-only at SG calendar day |
| marked_billed_at | DateTime? | markedBilledAt | T1 copy |
| marked_billed_by_id | String? | markedBilledById | T1 copy |
| external_reference | String? | externalReference | T1 copy |
| notes | String? | notes | T1 copy |
| waived_at | DateTime? | waivedAt | T1 copy |
| waived_by_id | String? | waivedById | T1 copy |
| waiver_reason | String? | waiverReason | T1 copy |
| cancelled_at | DateTime? | cancelledAt | T1 copy |
| cancelled_by_id | String? | cancelledById | T1 copy |
| cancellation_reason | String? | cancellationReason | T1 copy |
| cancellation_reconciliation_request_id | String? | cancellationReconciliationRequestId | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 66. BillingCoverageIssue → BillingCoverageIssue

Oakcloud table `billing_coverage_issues`. Treatment: **COPY**. Run after BillingOccurrence.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| client_service_id | String | clientServiceId | T1 copy |
| fee_line_id | String? | feeLineId | T1 copy |
| issue_type | BillingCoverageIssueType | type | T1 copy (enum kept) |
| severity | BillingCoverageIssueSeverity | severity | T1 copy (enum kept) |
| issue_key | String | issueKey | T1 copy |
| details | Json | details | T1 copy |
| first_detected_at | DateTime | firstDetectedAt | T1 copy |
| last_detected_at | DateTime | lastDetectedAt | T1 copy |
| resolved_at | DateTime? | resolvedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 67. DeadlineRule → DeadlineRule

Oakcloud table `deadline_rules`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| code | String | code | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| archived_at | DateTime? | archivedAt | T1 copy |
| archived_by_id | String? | archivedById | T1 copy |
| archive_reason | String? | archiveReason | T1 copy |
| current_version_id | String? | currentVersionId | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| updated_by_id | String? | updatedById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 68. DeadlineRuleVersion → DeadlineRuleVersion

Oakcloud table `deadline_rule_versions`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| rule_id | String | ruleId | T1 copy |
| version | Int | version | T1 copy |
| state | DeadlineRuleVersionState | state | T1 copy (enum kept) |
| schema_version | Int | schemaVersion | T1 copy |
| recurrence | Json | recurrence | T1 copy |
| applicability | Json | applicability | T1 copy |
| config_hash | String | configHash | T1 copy |
| draft_revision | Int | draftRevision | T1 copy |
| published_at | DateTime? | publishedAt | T1 copy |
| published_by_id | String? | publishedById | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 69. DeadlineRuleParameterDefinition → DeadlineRuleParameterDefinition

Oakcloud table `deadline_rule_parameter_definitions`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| rule_version_id | String | ruleVersionId | T1 copy |
| key | String | key | T1 copy |
| label | String | label | T1 copy |
| type | DeadlineParameterType | type | T1 copy (enum kept) |
| is_required | Boolean | isRequired | T1 copy |
| default_value | Json? | defaultValue | T1 copy |
| validation | Json? | validation | T1 copy |
| help_text | String? | helpText | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 70. DeadlineMilestoneTemplate → DeadlineMilestoneTemplate

Oakcloud table `deadline_milestone_templates`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| rule_version_id | String | ruleVersionId | T1 copy |
| milestone_key | String | milestoneKey | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| type | DeadlineType | type | T1 copy (enum kept) |
| generation_mode | DeadlineMilestoneGenerationMode | generationMode | T1 copy (enum kept) |
| date_expression | Json | dateExpression | T1 copy |
| business_day_adjustment | BusinessDayAdjustment | businessDayAdjustment | T1 copy (enum kept) |
| display_order | Int | displayOrder | T1 copy |
| is_active | Boolean | isActive | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 71. ServiceVariantDeadlineRule → ServiceVariantDeadlineRule

Oakcloud table `service_variant_deadline_rules`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| service_variant_id | String | serviceVariantId | T1 copy |
| rule_id | String | ruleId | T1 copy |
| enabled_by_default | Boolean | enabledByDefault | T1 copy |
| parameter_defaults | Json | parameterDefaults | T1 copy |
| schedule_defaults | Json | scheduleDefaults | T1 copy |
| display_order | Int | displayOrder | T1 copy |
| archived_at | DateTime? | archivedAt | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

