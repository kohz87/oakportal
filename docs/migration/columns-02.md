# Migration column mapping, part 2 of 8

Part of the Oakcloud to Oakportal column mapping. Index and rules: [README.md](README.md). Rules and step order: [MAPPING.md](MAPPING.md). Models not migrated: [dropped.md](dropped.md).

Transform codes are defined in MAPPING.md section 1. Models in this part: CompanyFormerName, CompanyAddress, CompanySharePointFolder, NoteTab, Contact, CompanyContact, ContactDetail, CompanyOfficer, ShareCapital, CompanyAuditor, CompanyShareholder, CompanyCharge, UserCompanyAssignment, ChartOfAccount, ChartOfAccountsMapping.

### Step 15. CompanyFormerName → CompanyFormerName

Oakcloud table `company_former_names`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| formerName | String | formerName | T1 copy |
| effectiveFrom | DateTime | effectiveFrom | T1 copy |
| effectiveTo | DateTime? | effectiveTo | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 16. CompanyAddress → CompanyAddress

Oakcloud table `company_addresses`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| addressType | AddressType | addressType | T1 copy (enum kept) |
| block | String? | block | T1 copy |
| streetName | String | streetName | T1 copy |
| level | String? | level | T1 copy |
| unit | String? | unit | T1 copy |
| buildingName | String? | buildingName | T1 copy |
| postalCode | String | postalCode | T1 copy |
| country | String | country | T1 copy |
| fullAddress | String | fullAddress | T1 copy |
| effectiveFrom | DateTime? | effectiveFrom | T1 copy |
| effectiveTo | DateTime? | effectiveTo | T1 copy |
| isCurrent | Boolean | isCurrent | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 17. CompanySharePointFolder → CompanySharePointFolder

Oakcloud table `company_sharepoint_folders`. Treatment: **COPY**. Connector reference must already be migrated.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String | workspaceId | T2 workspace id (target workspace) |
| company_id | String | companyId | T1 copy |
| connector_id | String | connectorId | T1 copy |
| drive_id | String | driveId | T1 copy |
| folder_item_id | String | folderItemId | T1 copy |
| folder_name | String | folderName | T1 copy |
| folder_web_url | String | folderWebUrl | T1 copy |
| last_verified_at | DateTime? | lastVerifiedAt | T1 copy |
| verified_by_id | String? | verifiedById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

### Step 18. NoteTab → NoteTab

Oakcloud table `note_tabs`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| title | String | title | T1 copy |
| content | String? | content | T1 copy |
| order | Int | order | T1 copy |
| companyId | String? | companyId | T1 copy |
| contactId | String? | contactId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 19. Contact → Contact

Oakcloud table `contacts`. Treatment: **COPY**. identificationNumber -> idNumber* (T4). Collisions on [workspace, identificationType, idNumberHash] are reported (see rules).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| contactType | ContactType | contactType | T1 copy (enum kept) |
| firstName | String? | firstName | T1 copy |
| lastName | String? | lastName | T1 copy |
| fullName | String | fullName | T1 copy |
| canonicalName | String? | canonicalName | T1 copy |
| alias | String? | alias | T1 copy |
| canonicalAlias | String? | canonicalAlias | T1 copy |
| identificationType | IdentificationType? | identificationType | T1 copy (enum kept) |
| identificationNumber | String? | Contact.idNumberEncrypted / idNumberPrefix / idNumberLast4 / idNumberHash | T4 ID number |
| nationality | String? | nationality | T1 copy |
| dateOfBirth | DateTime? | dateOfBirth | T1 copy |
| gender | ContactGender? | gender | T1 copy (enum kept) |
| corporateName | String? | corporateName | T1 copy |
| corporateUen | String? | corporateUen | T1 copy |
| fullAddress | String? | fullAddress | T1 copy |
| isActive | Boolean | isActive | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| deletedAt | DateTime? | deletedAt | T1 copy |

### Step 20. CompanyContact → CompanyContact

Oakcloud table `company_contacts`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| contactId | String | contactId | T1 copy |
| relationship | String | relationship | T1 copy |
| isPrimary | Boolean | isPrimary | T1 copy |
| isPoc | Boolean | isPoc | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| deletedAt | DateTime? | deletedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 21. ContactDetail → ContactDetail

Oakcloud table `contact_details`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenantId | String | workspaceId | T2 workspace id (target workspace) |
| contactId | String? | contactId | T1 copy |
| companyId | String? | companyId | T1 copy |
| detailType | ContactDetailType | detailType | T1 copy (enum kept) |
| value | String | value | T1 copy |
| label | String? | label | T1 copy |
| purposes | String[] | purposes | T1 copy |
| description | String? | description | T1 copy |
| displayOrder | Int | displayOrder | T1 copy |
| isPrimary | Boolean | isPrimary | T1 copy |
| isPoc | Boolean | isPoc | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |
| deletedAt | DateTime? | deletedAt | T1 copy |

### Step 22. CompanyOfficer → CompanyOfficer

Oakcloud table `company_officers`. Treatment: **COPY**. identificationNumber -> idNumber* (T4).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| contactId | String? | contactId | T1 copy |
| role | OfficerRole | role | T1 copy (enum kept) |
| name | String | name | T1 copy |
| identificationType | IdentificationType? | identificationType | T1 copy (enum kept) |
| identificationNumber | String? | CompanyOfficer.idNumberEncrypted / idNumberPrefix / idNumberLast4 / idNumberHash | T4 ID number |
| nationality | String? | nationality | T1 copy |
| address | String? | address | T1 copy |
| appointmentDate | DateTime? | appointmentDate | T1 copy |
| cessationDate | DateTime? | cessationDate | T1 copy |
| isCurrent | Boolean | isCurrent | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 23. ShareCapital → ShareCapital

Oakcloud table `share_capital`. Treatment: **COPY**. numberOfShares Int->BigInt. totalValue -> totalValueCents (T3). parValue stays Decimal (price per share).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| shareClass | String | shareClass | T1 copy |
| currency | String | currency | T1 copy |
| numberOfShares | Int | ShareCapital.numberOfShares | T8 Int -> BigInt |
| parValue | Decimal? | parValue | T1 copy (Decimal kept) |
| totalValue | Decimal | ShareCapital.totalValueCents | T3 cents |
| isPaidUp | Boolean | isPaidUp | T1 copy |
| isTreasury | Boolean | isTreasury | T1 copy |
| effectiveDate | DateTime? | effectiveDate | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 24. CompanyAuditor → CompanyAuditor

Oakcloud table `company_auditors`. Treatment: **COPY**. 

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| name | String | name | T1 copy |
| address | String? | address | T1 copy |
| appointmentDate | DateTime? | appointmentDate | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 25. CompanyShareholder → CompanyShareholder

Oakcloud table `company_shareholders`. Treatment: **COPY**. identificationNumber -> idNumber* (T4). numberOfShares Int->BigInt. percentageHeld stays Decimal.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| contactId | String? | contactId | T1 copy |
| name | String | name | T1 copy |
| shareholderType | ContactType | shareholderType | T1 copy (enum kept) |
| isNominee | Boolean | isNominee | T1 copy |
| identificationType | IdentificationType? | identificationType | T1 copy (enum kept) |
| identificationNumber | String? | CompanyShareholder.idNumberEncrypted / idNumberPrefix / idNumberLast4 / idNumberHash | T4 ID number |
| nationality | String? | nationality | T1 copy |
| placeOfOrigin | String? | placeOfOrigin | T1 copy |
| address | String? | address | T1 copy |
| shareClass | String | shareClass | T1 copy |
| numberOfShares | Int | CompanyShareholder.numberOfShares | T8 Int -> BigInt |
| percentageHeld | Decimal? | percentageHeld | T1 copy (Decimal kept) |
| currency | String | currency | T1 copy |
| allotmentDate | DateTime? | allotmentDate | T1 copy |
| transferDate | DateTime? | transferDate | T1 copy |
| isCurrent | Boolean | isCurrent | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 26. CompanyCharge → CompanyCharge

Oakcloud table `company_charges`. Treatment: **COPY**. amountSecured -> amountSecuredCents (T3).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| companyId | String | companyId | T1 copy |
| chargeHolderId | String? | chargeHolderId | T1 copy |
| chargeNumber | String? | chargeNumber | T1 copy |
| chargeType | String? | chargeType | T1 copy |
| description | String? | description | T1 copy |
| chargeHolderName | String | chargeHolderName | T1 copy |
| amountSecured | Decimal? | CompanyCharge.amountSecuredCents | T3 cents |
| amountSecuredText | String? | amountSecuredText | T1 copy |
| currency | String? | currency | T1 copy |
| registrationDate | DateTime? | registrationDate | T1 copy |
| dischargeDate | DateTime? | dischargeDate | T1 copy |
| isFullyDischarged | Boolean | isFullyDischarged | T1 copy |
| sourceDocumentId | String? | sourceDocumentId | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 27. UserCompanyAssignment → UserCompanyAssignment

Oakcloud table `user_company_assignments`. Treatment: **COPY**. Copied after Company and User.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| userId | String | userId | T1 copy |
| companyId | String | companyId | T1 copy |
| isPrimary | Boolean | isPrimary | T1 copy |
| createdAt | DateTime | createdAt | T1 copy |
| updatedAt | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

### Step 28. ChartOfAccount → ChartOfAccount

Oakcloud table `chart_of_accounts`. Treatment: **COPY-PER-WS**. System accounts (is_system, tenant_id NULL) are copied into the target workspace, keeping Oakcloud ids. parent_id is remapped. Reuse of deleted codes is handled in the migrator (decision D-09).

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| tenant_id | String? | workspaceId | T2 workspace id (target workspace) |
| company_id | String? | companyId | T1 copy |
| code | String | code | T1 copy |
| name | String | name | T1 copy |
| description | String? | description | T1 copy |
| account_type | AccountType | accountType | T1 copy (enum kept) |
| status | AccountStatus | status | T1 copy (enum kept) |
| parent_id | String? | parentId | T1 copy |
| sort_order | Int | sortOrder | T1 copy |
| is_system | Boolean | isSystem | T1 copy |
| is_tax_applicable | Boolean | isTaxApplicable | T1 copy |
| is_header | Boolean | isHeader | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |
| deleted_at | DateTime? | deletedAt | T1 copy |

### Step 29. ChartOfAccountsMapping → ChartOfAccountsMapping

Oakcloud table `chart_of_accounts_mappings`. Treatment: **COPY**. No tenant_id in Oakcloud. workspaceId comes from the company.

| Oakcloud column | Oakcloud type | Oakportal field | Transform |
|---|---|---|---|
| id | String | id | T1 copy |
| account_id | String | accountId | T1 copy |
| company_id | String | companyId | T1 copy |
| provider | AccountingProvider | provider | T1 copy (enum kept) |
| external_code | String? | externalCode | T1 copy |
| external_id | String? | externalId | T1 copy |
| external_name | String? | externalName | T1 copy |
| last_synced_at | DateTime? | lastSyncedAt | T1 copy |
| sync_status | String? | syncStatus | T1 copy |
| created_by_id | String? | createdById | T1 copy |
| created_at | DateTime | createdAt | T1 copy |
| updated_at | DateTime | updatedAt | T1 copy |

New in Oakportal with no Oakcloud source (default, or set by the migrator): `workspaceId`.

