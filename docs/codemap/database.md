# Database (prisma)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## prisma/schema
prisma/schema/audit.prisma — Models AuditLog and Proposal (audit trail and proposed changes)
prisma/schema/base.prisma — Shared enums: workspace and user status, permission action, actor type, audit channel, proposal source and status
prisma/schema/crm-company.prisma — Models for companies, former names, addresses, SharePoint folders and note tabs
prisma/schema/crm-contact.prisma — Models for contacts, contact details, company links, duplicate decisions and merges
prisma/schema/crm-screening.prisma — Screening results of contacts, what was decided about a possible match, and the checks in Sentroweb
prisma/schema/crm-enums.prisma — CRM enums such as entity type, company status and stage, risk rating, address and contact type
prisma/schema/crm-other.prisma — Models for communications, the ACRA register mirror and its sync state
prisma/schema/crm-structure.prisma — Models for officers, share capital, shareholders, auditor, charges and directors' fees by financial year
prisma/schema/identity.prisma — Models for users, memberships, roles, role permissions, sessions and password-reset tokens
prisma/schema/platform.prisma — Models for connectors, stored files, outbox email and job runs
prisma/schema/setup-ssic.prisma — Model SsicCode: the SSIC codes a workspace keeps for its company forms
prisma/schema/workspace.prisma — Workspace model

## prisma/seed-data
prisma/seed-data/client.ts — Seed-only Prisma client
prisma/seed-data/counts.ts — Counts seeded rows

## prisma/seed-data/crm
prisma/seed-data/crm/acra-client-row.ts — Builds the ACRA register row for a seeded client company
prisma/seed-data/crm/acra-entities-data.ts — The 20 made-up ACRA register rows (11 clients + 9 non-clients) for the seed
prisma/seed-data/crm/acra-entity-seed.ts — Type of one made-up ACRA register row
prisma/seed-data/crm/acra-iso-date.ts — Turns "12 Feb 2016" into "2016-02-12" for the ACRA seed
prisma/seed-data/crm/acra-non-client-rows.ts — Made-up ACRA rows for companies that are not clients yet
prisma/seed-data/crm/acra-postal-code.ts — Reads the six-digit postal code from the end of an address
prisma/seed-data/crm/acra-entities.ts — Seed step: upserts the sample ACRA entities by workspace and UEN
prisma/seed-data/crm/communications.ts — Seeds made-up mail threads matched to companies
prisma/seed-data/crm/companies-data.ts — Made-up company, officer and shareholder seed data (Kopi Lane Holdings and others)
prisma/seed-data/crm/companies.ts — Upserts the seed companies with their registered address
prisma/seed-data/crm/contact-detail-upsert.ts — Upserts one contact detail (email or phone) for a seed contact
prisma/seed-data/crm/contact-upsert.ts — Upserts one seed contact, encrypting and hashing any ID number
prisma/seed-data/crm/id-number-fields.ts — A made-up ID number as a contact or an officer stores it, encrypted and hashed
prisma/seed-data/crm/contacts-data.ts — Made-up people and corporate contacts for seeding
prisma/seed-data/crm/contacts.ts — Seeds contacts, their email and phone details and company links
prisma/seed-data/crm/officers.ts — Seeds company officers linked to seed contacts
prisma/seed-data/crm/parse-fye.ts — Parses a "30 Jun" style year end into day and month
prisma/seed-data/crm/parse-sg-address.ts — Splits a Singapore address string into address parts
prisma/seed-data/crm/registered-address.ts — Upserts a company's registered address from a full address string
prisma/seed-data/crm/seed-date.ts — Turns "12 Feb 2016" into a Singapore-midnight Date
prisma/seed-data/crm/shareholders.ts — Seeds share capital and shareholders per company
prisma/seed-data/crm/types.ts — Types for seed functions (raw client and user-id map)
prisma/seed-data/crm/seed-day.ts — A calendar day such as "12 Feb 2016" as the UTC midnight stored in a date column

## prisma/seed-data
prisma/seed-data/describe-database-target.ts — Formats host:port/database for log lines without credentials
prisma/seed-data/env.ts — requireEnv()
prisma/seed-data/expand-grants.ts — Expands permission grants into unique resource|action keys
prisma/seed-data/grant-type.ts — Types for a permission grant
prisma/seed-data/guard.ts — Refuses to seed port 5433
prisma/seed-data/password-hash-for.ts — Returns a bcrypt hash, reusing the stored one when it still matches
prisma/seed-data/require-id.ts — Looks up an id in a map or throws
prisma/seed-data/roles.ts — Roles and permission matrix
prisma/seed-data/sync-permissions.ts — Adds missing and removes stale permission rows for a role
prisma/seed-data/users.ts — Made-up demo users
prisma/seed-data/workspaces.ts — Demo workspaces upsert

## prisma
prisma/seed.ts — Seeds made-up demo data; idempotent
prisma/schema/work-calendar.prisma — Business calendar and holiday models
prisma/schema/work-catalog.prisma — Service family and variant models
prisma/schema/work-enums.prisma — Enums for services, deadlines, responsibility and tasks
prisma/schema/work-rules.prisma — Deadline rule, version, parameter and milestone models
prisma/schema/work-services.prisma — Client service, cycle, deadline occurrence and financial period models
prisma/schema/work-tasks.prisma — Task pipeline, task, stage, checklist and outcome models

## prisma/seed-data/work
prisma/seed-data/work/advance-seed-task.ts — Works a seeded task to its mockup stage through completeTaskStage, then pauses it when the mockup shows it paused
prisma/seed-data/work/apply-seed-deadline-actions.ts — Closes and waives a fixed set of seeded deadlines through closeDeadline and waiveDeadline
prisma/seed-data/work/apply-seed-service-state.ts — Brings a seeded service to its mockup state: ended on its end date, paused through pauseClientService, and cycles and deadlines...
prisma/seed-data/work/assign-seed-service.ts — Starts a client service through assignServiceVariant, or returns the one the company already has for this variant
prisma/seed-data/work/client-service-seed-data.ts — Services the mockup shows per company (matched by UEN)
prisma/seed-data/work/close-historical-deadlines.ts — Closes every OPEN sample deadline due before the cutoff with the proof note "Filed (sample data)", through closeDeadline,
prisma/seed-data/work/count-work-rows.ts — Row counts of the work sample data in one workspace, as printable lines
prisma/seed-data/work/create-seed-pipeline.ts — Creates a pipeline through the pipeline services: stages on the draft, publish, and a second published
prisma/seed-data/work/create-seed-task.ts — Creates a task from a published pipeline version through createTask, or returns the one already seeded
prisma/seed-data/work/find-company-id-by-uen.ts — The id of a live company in the workspace, found by its UEN, or null
prisma/seed-data/work/find-latest-published-version-id.ts — The id of the newest published version of a pipeline, found by name, or null
prisma/seed-data/work/find-member-id-by-name.ts — The user id of a workspace member with this name, or null
prisma/seed-data/work/find-seed-deadline.ts — One deadline of a company, found by its identity: milestone key and operative due date
prisma/seed-data/work/find-seed-task-deadline.ts — The deadline a seeded task links to: the company's earliest open deadline with this milestone, else its earliest of any status
prisma/seed-data/work/pick-stages-to-complete.ts — The ids of the stages to complete, in position order, so that `target` stages are finished in total
prisma/seed-data/work/pipeline-seed-data.ts — Client Onboarding comes from the mockup (version 2)
prisma/seed-data/work/publish-preset-rule.ts — Writes one preset as a rule whose version 1 is already PUBLISHED, with the rows createRule and
prisma/seed-data/work/seed-business-calendar.ts — Seeds the Singapore business calendar with weekends and MOM public holidays (idempotent)
prisma/seed-data/work/seed-client-services.ts — Assigns the mockup's services to the seeded companies through assignServiceVariant, generates cycles and deadlines
prisma/seed-data/work/seed-deadline-rules.ts — Creates and publishes the four reviewed SG presets (ECI, Form C, AGM, Annual return)
prisma/seed-data/work/seed-pipelines.ts — Pipelines and their published versions, through the pipeline services
prisma/seed-data/work/seed-service-catalog.ts — Service families and their variants with the deadline rules each variant starts
prisma/seed-data/work/seed-tasks.ts — Tasks from the mockup plus a few made-up ones, created from the newest published pipeline version and worked
prisma/seed-data/work/service-catalog-seed-data.ts — Made-up service families and variants (with their rule codes) for the seed
prisma/seed-data/work/task-seed-data.ts — Made-up task seeds: company, pipeline, owner, due date, stages done and linked deadline
prisma/seed-data/work/upsert-catalog-variant.ts — Upserts one variant inside its family and links it to its deadline rules (display order follows the seed list)
prisma/seed-data/work/seed-work-grants.ts — The permission grants the work seed's system ctx carries, so the seed runs the real services

## Phase 3: documents (vault, requests, templates, generation)

prisma/schema/docs-enums.prisma — Enums for the documents module (vault, requests, templates, generation)
prisma/schema/docs-generation.prisma — Document generation: generated documents, their sections, comments and drafts, and batches
prisma/schema/docs-requests.prisma — Document requests: a checklist sent to a company's contacts through one secure link
prisma/schema/docs-templates.prisma — Document templates: Word-style templates, reusable sections, the workspace letterhead and template presets
prisma/schema/docs-versions.prisma — History: the saved versions of templates, library sections and generated documents
prisma/migrations/20261223000000_document_sections/migration.sql — Adds the three version tables, directors' fees, and the live-document and signature-anchor columns (additive)
prisma/schema/docs-vault.prisma — Document vault: files, the processing record the queue reads, pages with text, tags,
prisma/schema/esign-enums.prisma — E-signing enums: envelope, recipient, field, event, delivery, source and visibility
prisma/schema/esign-envelopes.prisma — E-signing envelopes, their documents, recipients (with officer link) and who signs which document
prisma/schema/esign-pins.prisma — Contacts pinned as quick-pick signers in the new-envelope wizard, shared by the workspace
prisma/schema/esign-events.prisma — E-signing audit events, issued PDFs and certificates, SharePoint filing, email deliveries and attempts
prisma/schema/esign-fields.prisma — E-signing signature field placement and signer field values
prisma/schema/money-enums.prisma — Money enums: billing, agreement activation, FX, chart of accounts, accounting provider
prisma/schema/money-agreements.prisma — Service agreements, entities, items, item-entity links, agreement fee lines, service variant fee templates
prisma/schema/money-billing.prisma — Client service fee lines, billing occurrences (cents), billing coverage issues
prisma/schema/money-ledger.prisma — Exchange rates, chart of accounts (partial unique codes in SQL), accounting-software mappings
prisma/migrations/20261127110000_money/migration.sql — Creates the money tables and enums; adds ClientService billing columns
prisma/migrations/20261127160000_connector_types/migration.sql — Adds MAS_RATES, ACRA, SCREENING and ACCOUNTING to the ConnectorType enum
prisma/migrations/20261127120000_money_fixes/migration.sql — Billing rows must match their service's company; partial unique ChartOfAccount codes
prisma/seed-data/docs/agm-notice-doc.ts — Made-up notice of annual general meeting, with a repeat block over the shareholders and typed meeting details
prisma/seed-data/docs/build-extra-document-html.ts — Plain HTML for one made-up document: the heading on every page, then that page's lines
prisma/seed-data/docs/confidentiality-partial-doc.ts — Reusable confidentiality paragraph ({{> confidentiality}})
prisma/seed-data/docs/count-document-rows.ts — Count the document rows (templates, generated documents, vault, requests) in one workspace, for the seed summary
prisma/seed-data/docs/directors-resolution-doc.ts — Made-up written resolution of the directors, with a list of the officers and a signature block for each director
prisma/seed-data/docs/engagement-letter-doc.ts — Made-up engagement letter. Uses the catalogue placeholders, a typed fee ("engagement.fee") and two sections
prisma/seed-data/docs/extra-document-data.ts — Each entry becomes a page
prisma/seed-data/docs/partial-names.ts — Reference names of the seeded sections ({{> name}})
prisma/seed-data/docs/seed-docs-extras.ts — Files the made-up extra documents (rendered to PDF) under each seeded company through the vault upload service
prisma/seed-data/docs/seed-docs-generated.ts — Generates the three templates for each seeded company through the real batch services
prisma/seed-data/docs/seed-docs-letterhead.ts — A text-only letterhead (no images) for the firm
prisma/seed-data/docs/seed-docs-preset.ts — One preset over the seeded templates. Skipped when a preset with that name exists
prisma/seed-data/docs/seed-docs-request.ts — One open document request for Kopi Lane Holdings, created and sent through the real services
prisma/seed-data/docs/seed-docs-templates.ts — Creates the seeded sections, then the templates (a template can refer to a section)
prisma/seed-data/docs/seed-documents.ts — seeds the sample documents data (letterhead, templates, generated documents, vault, request)
prisma/seed-data/docs/sign-off-partial-doc.ts — Reusable closing lines ({{> sign-off}})
prisma/seed-data/docs/template-seed-data.ts — Made-up templates for the seeded firm. Typed keys (engagement.fee, meeting.*) are asked for in the Generate wizard

## Forms and intake (added with the forms and intake build)
prisma/schema/forms-enums.prisma — Enums for forms: field types, form and response status
prisma/schema/forms.prisma — Forms: definitions, fields, public links, responses, drafts, uploads and personal contact links
prisma/schema/intake.prisma — Intake: text read from a vault document, and one row per field change in a Proposal
prisma/seed-data/forms/assert-demo-database.ts — Refuses to seed unless the database is not named fresh, live or prod, and both the oaktree and demo workspaces exist with their seed names
prisma/seed-data/forms/build-ux-form-body.ts — Fills an empty made-up form: its questions, settings, publishing (if needed) and responses
prisma/seed-data/forms/clear-ux-form.ts — Empties a made-up form (uploads and their files, responses, questions) so it can be built again
prisma/seed-data/forms/find-ux-seed-ctx.ts — Finds the oaktree workspace and its Admin user as the context the made-up forms are created under
prisma/seed-data/forms/insert-ux-responses.ts — Writes one made-up response per row as a FormSubmission (raw seed write), then sets the form's submissionsCount
prisma/seed-data/forms/is-ux-form-complete.ts — Says whether a made-up form is whole: published, every question and seeded response, every upload file in storage (extras never matter)
prisma/seed-data/forms/read-storage-folder.ts — The folder the demo upload file goes to: always --storage, and never a folder inside this checkout
prisma/seed-data/forms/seed-client-onboarding.ts — "Client onboarding" form and two responses
prisma/seed-data/forms/seed-director-update.ts — "Director details update" form, one response and one draft
prisma/seed-data/forms/seed-forms-data.ts — Made-up answers for the demo forms
prisma/seed-data/forms/seed-forms-preset.ts — Nationalities list, find or create
prisma/seed-data/forms/seed-forms.ts — SeedForms entry point (two made-up forms, responses, one draft)
prisma/seed-data/forms/seed-one-ux-form.ts — Creates one made-up form; a whole one is skipped, a half-built one (or a rebuild) is emptied and built again
prisma/seed-data/forms/seed-ux-test-forms.ts — Entry that creates the five made-up "ZZ UX TEST" forms in the demo workspace (npx tsx, --storage <folder> needed, --rebuild; safe to rerun)
prisma/seed-data/forms/store-ux-upload.ts — Stores the tiny PNG for one made-up response as an upload tied to its submission
prisma/seed-data/forms/ux/build-ai-review.ts — The AI review stamp for a demo response, in Oakcloud's metadata shape, with the matching table columns
prisma/seed-data/forms/ux/build-response-metadata.ts — Builds the metadata of one made-up response: user agent, locale, review status, tags and extras
prisma/seed-data/forms/ux/choices-form-responses.ts — Made-up responses for "ZZ UX TEST Choices"
prisma/seed-data/forms/ux/choices-form.ts — Definition of "ZZ UX TEST Choices": choice fields with every option key, a name check and option rules
prisma/seed-data/forms/ux/crc32.ts — CRC-32 (the PNG chunk checksum) over a byte array
prisma/seed-data/forms/ux/dates-form-responses.ts — Made-up responses for "ZZ UX TEST Dates phone and time"
prisma/seed-data/forms/ux/dates-form.ts — Definition of "ZZ UX TEST Dates phone and time": date rules, phone and time zone defaults
prisma/seed-data/forms/ux/fill-answer-marks.ts — Swaps each drawn-signature mark in a response's answers for the PNG data URL
prisma/seed-data/forms/ux/info-form-responses.ts — Made-up responses for "ZZ UX TEST Info and text"
prisma/seed-data/forms/ux/info-form.ts — Definition of "ZZ UX TEST Info and text": info blocks, help text, widths, page breaks and conditions
prisma/seed-data/forms/ux/make-signature-png.ts — Builds a small drawn-looking signature PNG data URL for the made-up responses (no package)
prisma/seed-data/forms/ux/make-ux-field.ts — Turns one definition field into a FormField row for createMany, with the layout defaults filled
prisma/seed-data/forms/ux/png-chunk.ts — Builds one PNG chunk (length, type, data, checksum)
prisma/seed-data/forms/ux/repeat-form-responses.ts — Made-up responses for "ZZ UX TEST Repeat and uploads"
prisma/seed-data/forms/ux/repeat-form.ts — Definition of "ZZ UX TEST Repeat and uploads": a repeat section, repeat-fed dropdowns and upload rules
prisma/seed-data/forms/ux/settings-form-responses.ts — Made-up responses for "ZZ UX TEST Settings and signature"
prisma/seed-data/forms/ux/settings-form.ts — Definition of "ZZ UX TEST Settings and signature": a signature field and every form setting key
prisma/seed-data/forms/ux/tiny-png.ts — The 1 by 1 PNG that the made-up uploads carry
prisma/seed-data/forms/ux/ux-form-types.ts — Types and constants for the made-up "ZZ UX TEST" forms

## E-signing sample data
prisma/seed-data/esigning/seed-esigning.ts — Four made-up envelopes (draft, sent, completed, voided) built through the real e-signing services
prisma/seed-data/esigning/make-envelope.ts — Builds one envelope: draft, generated document, sequential signers, signature fields, optional send
prisma/seed-data/esigning/sign-as-recipient.ts — Signs as one signer through the public signing services (token, consent, signature)
prisma/seed-data/esigning/find-directors.ts — The seeded directors of a company as signers, tied to their officer and contact records
prisma/seed-data/esigning/find-finalised-document.ts — Finds a finalised generated document for a company and template
prisma/seed-data/esigning/signature-data-url.ts — A small made-up signature image as a PNG data URL
prisma/seed-data/billing/billing-seed-data.ts — sample fees, skipped service, dates, waiver reason
prisma/seed-data/billing/seed-billing-grants.ts — system grants for the seed
prisma/seed-data/billing/seed-billing-occurrences.ts — 2025–2026 occurrences, some billed, one waived
prisma/seed-data/billing/seed-billing.ts — the billing seed entry point
prisma/seed-data/billing/seed-fee-lines.ts — fee lines on the seeded services
prisma/seed-data/billing/seed-fee-templates.ts — default fees on the seeded variants
prisma/seed-data/money/manual-rate-seeds.ts — Made-up sample manual exchange rates.
prisma/seed-data/money/seed-manual-rates.ts — Seeds the sample manual exchange rates into a workspace.
prisma/seed-data/money/seed-system-accounts.ts — Seeds the standard chart of accounts into a workspace (chart only, no sample data).
prisma/seed-data/money/system-account-seeds.ts — The standard Singapore SME chart of accounts rows.
prisma/schema/setup-backups.prisma — Models SystemBackup, BackupSettings and BackupSchedule (global backups)
prisma/schema/setup-connectors.prisma — Connector usage and per-model settings
prisma/schema/setup-enums.prisma — Setup enums: backups, connector test results and the Score connection
prisma/schema/microsoft-365.prisma — Microsoft 365 (Phase 9): mailbox sync bookmarks, mailbox message links (one email once per company), calendar event links, the firm calendar id per connector
prisma/schema/setup-mcp.prisma — MCP tool switches, agent tokens for MCP clients, the single Score connection per workspace, and the receipts that make act-tool calls run once per key
prisma/schema/score.prisma — ScoreTrigger, ScoreJobLink and ScoreManualChoice (a person's Do it myself choice per Home item) models with their enums.

## prisma/schema
prisma/schema/signature-specimen.prisma — SignatureSpecimen: a person's saved signature and initials files, one row per person and workspace
prisma/schema/docs-vault-financial.prisma — Financial reading of a vault document and its line items, with the review status enums
prisma/schema/setup-oakcloud-import.prisma — OakcloudImport model and status enum.
