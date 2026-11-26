# Server services (src/server)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/server/acra
src/server/acra/find-client-company-ids.ts — Service: maps UENs that already belong to live companies to their ids (needs companies:read)
src/server/acra/get-acra-sync-state.ts — Service: reads the workspace's ACRA sync state
src/server/acra/schemas.ts — Zod schema for ACRA search input
src/server/acra/search-acra-entities.ts — Service: searches the ACRA mirror by name or UEN prefix

## src/server/audit-history
src/server/audit-history/audit-kind-rules.ts — History kinds and the channel and action prefixes that define them
src/server/audit-history/audit-kind-where.ts — Prisma filter for one audit history kind
src/server/audit-history/classify-audit-kind.ts — Classifies an audit row into a history kind
src/server/audit-history/list-audit-for-company.ts — Service: audit history for a company
src/server/audit-history/list-audit-for-contact.ts — Service: audit history for a contact
src/server/audit-history/list-audit-for-resource.ts — Service: audit history for any resource, filtered by kind
src/server/audit-history/schemas.ts — Zod schemas for audit history input

## src/server/auth
src/server/auth/change-password.ts — Service: change own password (needs current)
src/server/auth/dummy-hash.ts — Dummy hash for constant-time unknown-email sign-in
src/server/auth/normalize-email.ts — Lower-cases emails
src/server/auth/password-rules.test.ts — Tests for password rules
src/server/auth/password-rules.ts — Password rules (min 12, number, upper, lower, 72 bytes)
src/server/auth/record-sign-in-failure.ts — Records a failed sign-in attempt and its audit row (written by the system as "Failed sign-in")
src/server/auth/request-password-reset.ts — Service: issue reset token and email it
src/server/auth/reset-password.ts — Service: set password from token (single use)
src/server/auth/reset-ttl.ts — Reset link lifetime (30 min)
src/server/auth/schemas.ts — Zod schemas for sign-in, reset, new password
src/server/auth/sign-in.ts — Service: verify credentials, create session
src/server/auth/sign-out.ts — Service: revoke session by token

## src/server/communication
src/server/communication/list-communications.ts — Service: lists communications of live companies, newest first
src/server/communication/log-communication.ts — Service: logs a communication, or proposes it when an agent calls
src/server/communication/propose-communication.ts — Creates a pending proposal for an agent-logged communication
src/server/communication/schemas.ts — Zod schemas and channel and direction lists for communications

## src/server/companies
src/server/companies/add-charge.ts — Service: adds a charge to a company
src/server/companies/add-company-note.ts — Service: adds a note to a company
src/server/companies/add-former-name.ts — Service: adds a former name to a company
src/server/companies/add-officer.ts — Service: adds an officer to a company
src/server/companies/add-shareholder.ts — Service: adds a shareholder to a company
src/server/companies/assert-contact-exists.ts — Checks a linked contact exists in the workspace
src/server/companies/assert-company-live.ts — Throws when the company is missing or soft-deleted (guards child-row edits)
src/server/companies/assert-owner-is-member.ts — Refuses an owner id that is not an active member of the workspace
src/server/companies/assign-company-owner.ts — Service: assigns the company owner
src/server/companies/audit-json.ts — Converts a value for an audit before/after column
src/server/companies/company-filter-where.ts — Builds the company list where clause (name, UEN, former names, owner, stage)
src/server/companies/company-stage-counts.ts — Service: counts companies per stage
src/server/companies/convert-value.ts — Makes a value plain (BigInt and Decimal to string)
src/server/companies/create-company.ts — Service: creates a company with optional address and paid-up capital (rejects a duplicate UEN or a non-member owner)
src/server/companies/end-officer.ts — Service: ends an officer's appointment
src/server/companies/get-company.ts — Service: one company with related records and owner name; linked contacts (names, primary email and phone) only with contacts:read, else a count
src/server/companies/id-number-fields.ts — Turns a plain ID number into the stored encrypted, hash, prefix and last-four columns
src/server/companies/list-companies.ts — Service: lists companies with filters, paging and stage counts
src/server/companies/pick-fields.ts — Picks named fields from a row for audit snapshots
src/server/companies/pick-primary-details.test.ts — Tests for pick-primary-details
src/server/companies/pick-primary-details.ts — Picks each contact's first email and phone from sorted contact details
src/server/companies/remove-shareholder.ts — Service: removes a shareholder
src/server/companies/restore-company.ts — Service: restores a soft-deleted company
src/server/companies/schemas.ts — Zod schemas and enum lists for all company services
src/server/companies/scoped-tx.ts — Type of the client inside a scoped transaction
src/server/companies/set-company-address.ts — Service: sets a company address of a given type
src/server/companies/set-company-stage.ts — Service: moves a company to a new stage
src/server/companies/soft-delete-company.ts — Service: soft-deletes a company
src/server/companies/to-plain.ts — Makes a row safe to return (BigInt and Decimal become strings)
src/server/companies/update-charge.ts — Service: updates a company charge
src/server/companies/update-company-note.ts — Service: updates a company note
src/server/companies/update-company.ts — Service: updates company fields, and optionally owner, registered address and paid-up capital, in one transaction
src/server/companies/update-officer.ts — Service: updates an officer
src/server/companies/update-shareholder.ts — Service: updates a shareholder
src/server/companies/upsert-share-capital.ts — Service: creates or updates a company's share capital
src/server/companies/without-id-secrets.ts — Removes ID number ciphertext and hash from a row
src/server/companies/write-company-address.ts — Writes a current address inside a transaction (history kept, optional skip when unchanged)
src/server/companies/full-address-of.ts — One-line Singapore address from address parts
src/server/companies/write-company-owner.ts — Changes a company owner inside a transaction, with its audit entry
src/server/companies/write-paid-up-capital.ts — Saves the paid-up ordinary-share line the company form edits
src/server/companies/write-share-capital.ts — Creates or updates a share capital line inside a transaction and refreshes paid-up capital Removes ID number ciphertext and hash from a row

## src/server/contacts
src/server/contacts/add-contact-detail.ts — Service: adds an email, phone, website or other detail to a contact
src/server/contacts/canonical-text.ts — Lower-cases and strips accents and punctuation for name matching
src/server/contacts/collect-duplicate-pairs.test.ts — Tests for collectDuplicatePairs
src/server/contacts/collect-duplicate-pairs.ts — Pure: finds duplicate contact pairs from loaded rows
src/server/contacts/for-each-unordered-pair.ts — Visits every unordered pair of items
src/server/contacts/comparable-value.ts — Normalizes email and phone values for comparison
src/server/contacts/contact-fingerprint.ts — Hash of a contact's content, used to detect changes
src/server/contacts/create-contact.ts — Service: creates a contact with an encrypted ID number and optional email/phone details in one transaction; a concurrent duplicate ID gives ConflictError
src/server/contacts/decided-candidate-ids.ts — Finds duplicate candidates already ruled out as NOT_DUPLICATE while both records are unchanged
src/server/contacts/duplicate-pair-key.ts — Stable key for a pair of contact ids
src/server/contacts/find-duplicate-contacts.ts — Service: finds contacts that may be the same person or company, minus ruled-out pairs
src/server/contacts/get-contact.ts — Service: one contact with its details and linked companies (company names need companies:read)
src/server/contacts/group-contacts-by.ts — Groups contacts by a key
src/server/contacts/hide-decided-candidates.test.ts — Tests for hideDecidedCandidates
src/server/contacts/hide-decided-candidates.ts — Drops candidates ruled out by a stored decision while fingerprints still match
src/server/contacts/identity-fingerprint.ts — Hash of a contact's identity at the time of a duplicate decision
src/server/contacts/link-contact-to-company.ts — Service: links a contact to a company under a role (audits contact and company)
src/server/contacts/link-key.ts — Key identifying a company link by company and role
src/server/contacts/list-contacts.ts — Service: lists contacts with masked ID numbers, nationality and active company links; search also matches an exact ID number by hash
src/server/contacts/list-duplicate-pairs.ts — Service: open duplicate pairs, master record on the left
src/server/contacts/load-contact-company-links.ts — Active company links (id, name) for a batch of contacts; names need companies:read
src/server/contacts/merge-contact-details.ts — Moves live details of merged contacts to the master, folding duplicates and keeping one primary per type
src/server/contacts/merge-contact-id-number.ts — Gives the master a source's ID number if it has none and clears every source's ID columns
src/server/contacts/merge-contact-references.ts — Re-points officer, shareholder, charge-holder and note references from merged contacts to the master
src/server/contacts/merge-contacts.ts — Service: merges contacts into a master (needs contacts:delete) and records the merge
src/server/contacts/order-pair-by-master.test.ts — Tests for orderPairByMaster
src/server/contacts/order-pair-by-master.ts — Puts the record that stays (more company links, then older) on the left of a duplicate pair
src/server/contacts/record-duplicate-decision.ts — Service: records that two contacts are or are not duplicates
src/server/contacts/remove-contact-detail.ts — Service: soft-deletes a contact detail
src/server/contacts/rethrow-unique-conflict.test.ts — Tests for rethrowUniqueConflict
src/server/contacts/rethrow-unique-conflict.ts — Turns a Prisma unique violation (P2002) into a ConflictError
src/server/contacts/reveal-id-number.ts — Service: decrypts and returns an ID number (needs contacts:update), with an audit row
src/server/contacts/scoped-tx.ts — Type of the transaction client from a scoped $transaction
src/server/contacts/schemas.ts — Zod schemas for all contact services, including create-time details
src/server/contacts/shared-identity-ids.ts — Ids of contacts that share an identity value with another
src/server/contacts/count-by.ts — Counts items per non-empty key
src/server/contacts/shares-a-value.ts — True when two value sets share an entry
src/server/contacts/snapshot-of.ts — Contact snapshot for a merge record, without secrets or any ID digits
src/server/contacts/unlink-contact-from-company.ts — Service: ends a contact's company links (audits contact and company)
src/server/contacts/update-contact.ts — Service: updates a contact, re-encrypting a changed ID number

## src/server/relationships
src/server/contacts/values-by-contact.ts — Email and phone values grouped by contact
src/server/relationships/list-shared-addresses.ts — Service: addresses used by two or more companies
src/server/relationships/list-shared-people.ts — Service: contacts linked to two or more companies
src/server/relationships/normalize-address.ts — Comparison key for addresses

## Phase 3: documents (vault, requests, templates, generation)

src/server/generation/add-document-comment.ts — Adds an open comment to a generated document
src/server/generation/assert-draft-document.ts — Only drafts can be rendered or edited. A finalised document must be unlocked first
src/server/generation/batch-status-rollup.test.ts — tests for batch status rollup
src/server/generation/batch-status-rollup.ts — A batch is COMPLETED when every item is generated, PARTIAL when some are, and DRAFT before any
src/server/generation/build-document-title.test.ts — tests for build document title
src/server/generation/build-document-title.ts — "DR_Appointment of Corp Sec_Kopi Lane Holdings_27 Nov 2026", the title pattern the mockup uses
src/server/generation/claim-batch-item.ts — A claim older than this is treated as abandoned (the render process stopped), so the item can be tried again
src/server/generation/failure-message.ts — The text shown for a failed item: app errors say what went wrong; anything else gets a plain line
src/server/generation/file-data-uri.ts — A stored image as a data URI for the letterhead band, or null when there is no image
src/server/generation/finalise-generated-document.ts — Locks the document and files a copy of its PDF in the company's vault (source GENERATED)
src/server/generation/find-missing-placeholders.test.ts — tests for find missing placeholders
src/server/generation/find-missing-placeholders.ts — Keys with no text in the data, resolved the way the renderer resolves them. A blank value counts as missing
src/server/generation/generate-batch-item.ts — Validates then renders one item, then refreshes the batch status. The UI calls this once per item, in order
src/server/generation/get-generated-document.ts — One generated document with its company, template, author names and comments
src/server/generation/list-generated-documents.ts — Generated documents, newest first. Search matches the title, the company name or the template name
src/server/generation/list-generation-sources.ts — What the Generate wizard offers: active templates with their placeholder keys, presets and companies
src/server/generation/load-active-templates.ts — The chosen templates in the order given. Any that are deleted or inactive stop the batch
src/server/generation/load-batch-item-context.ts — One batch item with its batch, template and generated document. The document must have a company
src/server/generation/load-generation-companies.ts — The chosen companies in the order given. Any that are deleted or missing stop the batch
src/server/generation/load-letterhead-chrome.ts — The running header and footer for a letterhead, with its images embedded
src/server/generation/load-letterhead.ts — The workspace letterhead when it is switched on, otherwise null
src/server/generation/load-live-document.ts — A generated document that has not been deleted, in the caller's workspace
src/server/generation/load-partials.ts — Reusable partials in the workspace, handed to the template renderer for {{partial}} references
src/server/generation/load-template-data.ts — template data for one company, from the same snapshot and builder the preview uses
src/server/generation/mark-item-failed.ts — Records a render failure on the item. Only the message is stored, never the stack
src/server/generation/plan-batch-items.test.ts — tests for plan batch items
src/server/generation/plan-batch-items.ts — One item per company and template, companies first, in the order picked
src/server/generation/read-generated-pdf.ts — The PDF of a generated document, for the preview and the download route
src/server/generation/read-page-margins.test.ts — tests for read page margins
src/server/generation/read-page-margins.ts — Margins in millimetres from the letterhead JSON. Missing or invalid sides fall back to the defaults
src/server/generation/read-placeholder-keys.test.ts — tests for read placeholder keys
src/server/generation/read-placeholder-keys.ts — Placeholder keys from a template's stored JSON. Entries are plain strings or objects with a "key" string
src/server/generation/refresh-batch-status.ts — Sets the batch status from its items' statuses
src/server/generation/render-batch-item.ts — Renders one draft to PDF and keeps the file
src/server/generation/schemas.ts — Schemas
src/server/generation/set-document-comment-status.ts — Resolves a comment or reopens it. Resolving records who did it and when
src/server/generation/short-company-name.ts — "Kopi Lane Holdings Pte. Ltd." to "Kopi Lane Holdings", for titles and file names
src/server/generation/start-generation-batch.ts — Starts a batch: one draft document and one batch item per company and template. Nothing is rendered yet
src/server/generation/unlock-generated-document.ts — Puts a finalised document back to draft. The reason is required and goes into the audit entry
src/server/generation/validate-batch-item.ts — Checks the placeholders of one item against its company and the batch values. Missing ones become diagnostics
src/server/generation/with-master-values.test.ts — tests for with master values
src/server/generation/with-master-values.ts — Batch-wide typed values fill the keys the company record does not supply. Keys the system derives
src/server/generation/write-rendered-item.ts — Saves the rendered HTML, the PDF file and the data used, and marks the item generated. One short transaction
src/server/requests/build-request-link.test.ts — tests for build request link
src/server/requests/build-request-link.ts — The public link for a request token: base URL (see publicBaseUrl), then /r/ and the token
src/server/requests/build-request-mail.test.ts — tests for build request mail
src/server/requests/build-request-mail.ts — The email to one recipient. Plain text only; it names the company and the items, never a staff member
src/server/requests/cancel-request.ts — Cancels an open request. Its link stops working at once
src/server/requests/client-upload-for-item.ts — A client uploads a file for one checklist item through the secure link (a client-link ctx, so no permission check)
src/server/requests/create-document-request.ts — Creates a draft document request for a company, with its recipients and checklist, in one transaction
src/server/requests/due-reminder-requests.ts — Open requests whose next reminder is due. The reminder job calls this with a system ctx for one workspace
src/server/requests/generate-request-token.test.ts — tests for generate request token
src/server/requests/generate-request-token.ts — A link token: 32 random bytes, URL-safe, 43 characters
src/server/requests/get-request-link.ts — The public link of a request, decrypted for staff so they can copy it again
src/server/requests/get-request.ts — One document request with its recipients and checklist
src/server/requests/hash-request-token.test.ts — tests for hash request token
src/server/requests/hash-request-token.ts — Only a hash of a request link token is stored as a lookup key. The token itself is kept encrypted
src/server/requests/is-request-expired.ts — true once a request link has expired
src/server/requests/list-request-contacts.ts — The people linked to a company who have an email address, sorted by name. Read-only
src/server/requests/list-requests-for-company.ts — All document requests of one company, newest first
src/server/requests/load-request-summaries.ts — Requests with their recipients and checklist, newest first. The caller checks the permission
src/server/requests/mark-item-received.ts — Staff mark a checklist item received without a file (for example, a document that came by post or email)
src/server/requests/next-reminder-at.test.ts — tests for next reminder at
src/server/requests/next-reminder-at.ts — The time of the next reminder, a whole number of days after the given moment
src/server/requests/next-request-status.test.ts — tests for next request status
src/server/requests/next-request-status.ts — The request status after its checklist changed. Cancelled requests stay cancelled
src/server/requests/public-base-url.test.ts — tests for the public base URL fallback
src/server/requests/public-base-url.ts — base URL for client links: APP_PUBLIC_URL, else APP_URL
src/server/requests/public/load-public-request.ts — The public view of the request a client-link ctx points at
src/server/requests/public/notice-code-of.ts — Maps a thrown error from an upload to the notice the person sees. Only the code leaves the server
src/server/requests/public/parse-notice-code.ts — The notice code from the query string, or null when it is missing or unknown
src/server/requests/public/public-notice-code.ts — Short codes for the notice under a public request page. The page turns a code into a sentence and never shows
src/server/requests/public/public-notice-text.ts — The sentence shown for a notice code
src/server/requests/public/public-notice.test.ts — tests for public notice
src/server/requests/public/public-request-state.test.ts — tests for public request state
src/server/requests/public/public-request-state.ts — What the public page shows: cancelled wins, an unsent draft is not active, a request whose items are all in is
src/server/requests/public/public-request-view.ts — Everything the public page may show: the company name, the message, the checklist and the due date
src/server/requests/public/resolve-request-by-token.ts — The one raw read of a business table, and the only place a public link is looked up
src/server/requests/public/run-client-upload.ts — runs one public upload, returns the redirect
src/server/requests/public/upload-rate-key.ts — rate-limit key for a link
src/server/requests/public/upload-rate-rule.ts — uploads per link per hour
src/server/requests/request-expiry.test.ts — tests for request expiry
src/server/requests/request-expiry.ts — when a request link expires (30 days after the later of due date and send)
src/server/requests/request-resource.ts — Document requests are checked against the vault permission
src/server/requests/request-status-types.ts — States as the database stores them (ClientRequestStatus and DocumentRequestItemStatus)
src/server/requests/request-summary.ts — Request summary
src/server/requests/request-tx.ts — The client a scoped transaction callback receives, the same shape as companies/scoped-tx.ts
src/server/requests/resolve-request-recipients.ts — The chosen people, each with the address the link goes to
src/server/requests/schemas.ts — Input rules for document requests. Dates arrive as yyyy-mm-dd and are stored as UTC midnight of that day
src/server/requests/send-document-request.ts — Marks a draft request as sent and emails each recipient the link
src/server/requests/send-request-reminder.ts — Sends a reminder about the items still waiting
src/server/requests/settle-request-after-receipt.ts — Moves the request to the status its checklist now implies, and records who resolved it. Returns the new status
src/server/requests/summarize-request-items.test.ts — tests for summarize request items
src/server/requests/summarize-request-items.ts — How many checklist items are received, and the percentage for the progress bar
src/server/requests/unique-text.ts — Trims each value, drops empty ones and removes repeats, keeping the first order
src/server/templates/archive-partial.ts — soft-deletes a partial with audit
src/server/templates/archive-template.ts — soft-deletes a template with audit
src/server/templates/create-partial.ts — creates a partial with a unique reference name
src/server/templates/create-template.ts — Creates a Word template in the caller's workspace. Without content the template starts empty
src/server/templates/get-letterhead.ts — the workspace letterhead or null
src/server/templates/get-partial.ts — one live partial or NotFound
src/server/templates/get-template.ts — One live template with its editor JSON, or NotFoundError
src/server/templates/insert-partial.ts — partial insert and audit in one transaction
src/server/templates/insert-template.ts — Inserts a template and its audit entry in one transaction
src/server/templates/letterhead-image-uri.ts — letterhead image as a data URI
src/server/templates/letterhead-print.ts — letterhead for the PDF renderer
src/server/templates/list-partials.ts — lists live partials with search and category
src/server/templates/list-presets.ts — presets with their template ids in order
src/server/templates/list-templates.ts — Live templates in the caller's workspace, newest edits first. The HTML body is not loaded
src/server/templates/load-company-snapshot.ts — one company, its officers, shareholders, primary contact and firm name as a snapshot (the single source of template data)
src/server/templates/load-partial-map.ts — loads partials and the partials they reference
src/server/templates/load-preview-contact.ts — primary contact name, e-mail and phone
src/server/templates/load-preview-snapshot.ts — sample company, officers, shareholders and contact
src/server/templates/margins-of.ts — page margins from stored JSON or defaults
src/server/templates/normalize-preset-name.ts — normalized preset name
src/server/templates/partial-preview-html.ts — partial filled with the sample company
src/server/templates/partial-usage.ts — counts templates using each partial
src/server/templates/prepare-template-write.ts — What a save stores next to the editor JSON: the sanitized source HTML (tokens kept as written) and the
src/server/templates/render-template-pdf.ts — renders a template to PDF with sample data and letterhead
src/server/templates/require-person-writer.ts — Template and partial changes are made by a signed-in person, never by an agent. Returns the user id
src/server/templates/save-letterhead.ts — saves the letterhead (sanitized, images stored)
src/server/templates/save-preset.ts — creates or updates a preset and its items
src/server/templates/schemas.ts — A tiptap document. Only the root shape is checked here; the renderer ignores unknown nodes
src/server/templates/store-letterhead-image.ts — checks and stores a PNG or JPEG letterhead image
src/server/templates/templates-using-partial.ts — templates that reference one partial
src/server/templates/unique-partial-name.ts — maps a duplicate name to a conflict
src/server/templates/update-partial.ts — saves a partial; refuses a rename while in use
src/server/templates/update-template.ts — saves a template, bumps the version, audits
src/server/vault/add-vault-tag.ts — Adds a tag to a document. The tag is found by name within the document's company
src/server/vault/assert-person-write.ts — Agents (Score, MCP) cannot change vault documents directly. Their writes would need a proposal, and the vault
src/server/vault/assert-vault-company.ts — The company must exist and be live in the workspace (the caller's scope applies)
src/server/vault/assert-vault-contacts.ts — Every contact id must exist in the workspace
src/server/vault/build-upload-pages.ts — Page rows for a new file. Images count as one page; Word and Excel files have no pages here
src/server/vault/create-vault-rows.ts — Writes the Document, its ProcessingDocument, pages, contact link, history and audit in one transaction
src/server/vault/decide-vault-duplicate.ts — Records what a person decided about a suspected duplicate
src/server/vault/delete-vault-document.ts — Moves a document to the bin. Its file and history stay until the bin is emptied
src/server/vault/detect-vault-file.ts — Detects the real type from the bytes. Only PDF, PNG, JPEG, DOCX and XLSX are accepted
src/server/vault/discard-orphan-vault-document.ts — bins a vault upload whose request item could not be marked received
src/server/vault/discard-stored-file.ts — Removes a StoredFile row and its bytes after the document rows could not be saved
src/server/vault/duplicate-status-for.test.ts — tests for duplicate status for
src/server/vault/duplicate-status-for.ts — The duplicate state a decision leaves the document in
src/server/vault/find-duplicate-by-hash.ts — The oldest live document with the same file bytes (SHA-256), or null
src/server/vault/get-vault-document-file.ts — The stored bytes of a live document, after the read permission and the workspace scope. Used by the file route
src/server/vault/get-vault-document.ts — One vault document with everything its screen shows: pages, tags, links, contacts, duplicates and history
src/server/vault/image-size.ts — Size in pixels of a PNG or JPEG. Zero when the header cannot be read; the file is still kept
src/server/vault/is-inline-mime.ts — PDFs and images open in the browser; Word and Excel files are downloaded instead
src/server/vault/jpeg-size.test.ts — tests: SOI, an APP0 segment (length 16), then a baseline SOF0 frame header for 320 wide and 200 high
src/server/vault/jpeg-size.ts — Walks the JPEG segments to the first frame header (SOF0..SOF15, without DHT, JPG and DAC) and reads its size
src/server/vault/link-vault-document.ts — Links two live vault documents (for example a purchase order to its invoice)
src/server/vault/list-vault-company-options.ts — Live companies for the company pickers of the vault (upload and document details)
src/server/vault/list-vault-contact-options.ts — Contacts for the contact picker of a document. Limited to 200 names, alphabetical
src/server/vault/list-vault-documents.ts — The vault queue: documents of the active workspace, filtered by queue status, category, company, tag and text
src/server/vault/load-company-names.ts — Company names for the given ids (live companies only), keyed by id
src/server/vault/load-processing-rows.ts — Processing records of the given documents, keyed by document id
src/server/vault/load-vault-contacts.ts — People and corporate contacts linked to a document
src/server/vault/load-vault-document-row.ts — The document and its processing record in the active workspace. Deleted documents are found only when
src/server/vault/load-vault-duplicates.ts — Duplicate state of a document: the copy it was matched to, the copies that point at it, and the decisions taken
src/server/vault/load-vault-history.ts — The latest 100 history lines of a document, newest first. Client uploads have no user and read "Client"
src/server/vault/load-vault-links.ts — Links between this document and other vault documents, in either direction
src/server/vault/load-vault-pages.ts — Load vault pages
src/server/vault/load-vault-status-counts.ts — Count per queue tile. Each tile counts the whole vault, so the tiles do not change with the other filters
src/server/vault/load-vault-tags.ts — Tags on one document, oldest first
src/server/vault/png-size.test.ts — tests for png size
src/server/vault/png-size.ts — Reads width and height from the IHDR chunk. Returns null when the bytes are not a PNG
src/server/vault/queue-status-label.test.ts — tests for queue status label
src/server/vault/queue-status-label.ts — The queue wording for a pipeline state, as the mockup shows it
src/server/vault/read-pdf-page.ts — Size, rotation and text of one PDF page
src/server/vault/read-pdf-pages.ts — Reads page count and per-page text with pdf.js (legacy build, runs without a worker on the server)
src/server/vault/read-pdf-text.test.ts — tests for read pdf text
src/server/vault/read-pdf-text.ts — Page text as it is stored: NUL bytes (which Postgres text cannot hold) and runs of white space are removed
src/server/vault/record-vault-event.ts — One history line for a vault document. Call inside the transaction that made the change
src/server/vault/remove-vault-tag.ts — Takes a tag off a document. The tag itself stays for other documents
src/server/vault/resolve-upload-links.ts — Checks the company, contact and request item ids inside the workspace. A request item fixes the company to the
src/server/vault/restore-vault-document.ts — Takes a document back out of the bin
src/server/vault/schemas.ts — Schemas
src/server/vault/set-vault-deleted.ts — Soft-deletes (deleted = true) or restores (deleted = false) a document. Files and history are kept
src/server/vault/sha256-hex.ts — Sha256 hex
src/server/vault/sync-vault-contact-links.ts — Makes the document's contact links match contactIds: adds the new ones and removes the rest
src/server/vault/unlink-vault-document.ts — Removes a link that touches this document. A link from another document is not reachable from here
src/server/vault/update-vault-document.ts — Changes the name, category, sub-category, company and contact links of a live document
src/server/vault/upload-vault-document.ts — Files one document into the vault. Order: permission, detect the real type, check links, hash and read pages,
src/server/vault/vault-constants.ts — Accepted vault file kinds and their MIME types. The kind is detected from the bytes, never from the file name
src/server/vault/vault-db.ts — The scoped client, or the scoped transaction client inside a write. Helpers accept either
src/server/vault/vault-list-where.test.ts — tests for vault list where
src/server/vault/vault-list-where.ts — The Prisma where for the vault list. Only the latest version of each document is listed, and deleted ones are
src/server/vault/vault-status-groups.ts — Queue filters. Each one is a set of pipeline states; "duplicates" is a duplicate flag instead
src/server/vault/vault-types.ts — Vault types

## src/server/esigning
src/server/esigning/access-mode-for.ts — The access mode a signer gets
src/server/esigning/activate-recipient.ts — Gives a signer a fresh link (the old one stops working) and marks them notified
src/server/esigning/add-envelope-document.ts — Adds one PDF to a draft envelope
src/server/esigning/assert-draft-envelope.ts — Only a draft can be edited; a sent envelope is changed by voiding it or correcting a signer
src/server/esigning/assert-envelope-state.ts — Throws a conflict unless the envelope is in one of the allowed statuses
src/server/esigning/assert-recipient-links.ts — E-signing: assert recipient links
src/server/esigning/auto-place-layout.test.ts — Tests for auto place layout
src/server/esigning/auto-place-layout.ts — E-signing: auto place layout
src/server/esigning/auto-place-signature-fields.ts — Puts a signature and a date for each signer on the last page of each document they sign, stacked
src/server/esigning/build-signing-link.test.ts — Tests for build signing link
src/server/esigning/build-signing-link.ts — E-signing: build signing link
src/server/esigning/build-signing-mail.ts — E-signing: build signing mail
src/server/esigning/count-by-tab.ts — Counts for the five tabs from counts by status
src/server/esigning/create-envelope-draft.ts — E-signing: create envelope draft
src/server/esigning/ensure-pdf-upload.ts — E-signing: ensure pdf upload
src/server/esigning/envelope-status-label.ts — Wording of each envelope status, as the mockup shows it
src/server/esigning/envelope-tabs.test.ts — Tests for envelope tabs
src/server/esigning/envelope-tabs.ts — E-signing: envelope tabs
src/server/esigning/find-links-to-clear.ts — The recipients of a draft whose contact or officer link does not belong to the company the draft is moving to
src/server/esigning/find-recipients-with-history.ts — Which of these recipients already have a trail: audit events, email deliveries or filled field values
src/server/esigning/find-send-problems.test.ts — Tests for find send problems
src/server/esigning/find-send-problems.ts — E-signing: find send problems
src/server/esigning/first-active-signers.test.ts — Tests for first active signers
src/server/esigning/first-active-signers.ts — E-signing: first active signers
src/server/esigning/fix-recipient-email.ts — Corrects a waiting signer's email after sending
src/server/esigning/generate-certificate-id.test.ts — Tests for generate certificate id
src/server/esigning/generate-certificate-id.ts — Letters and digits without the look-alikes (0, O, 1, I, L)
src/server/esigning/get-envelope-document-file.ts — The original PDF of one envelope document
src/server/esigning/get-envelope.ts — Full view of one envelope for the envelope page and for the wizard to resume a draft
src/server/esigning/get-issued-artifact-file.ts — The bytes of an issued artifact (signed PDF, certificate, package) for download
src/server/esigning/get-recipient-link.ts — The signing link of one signer, decrypted so staff can copy it
src/server/esigning/hash-signing-token.ts — SHA-256 hex of a link token: the only form used to look a link up
src/server/esigning/is-envelope-tab.ts — E-signing: is envelope tab
src/server/esigning/kept-text.ts — Trimmed text up to max characters
src/server/esigning/list-envelopes.ts — E-signing: list envelopes
src/server/esigning/live-statuses.ts — Statuses in which signers hold live links
src/server/esigning/load-envelope.ts — The live envelope in the active workspace
src/server/esigning/load-send-snapshot.ts — Everything the send rules look at, read in one place
src/server/esigning/mint-recipient-token.ts — E-signing: mint recipient token
src/server/esigning/optional-text.ts — Trimmed text up to max characters; blank or missing becomes null
src/server/esigning/person-user-id.ts — Writes that change envelopes need a signed-in person
src/server/esigning/read-page-count.ts — Page count of a PDF
src/server/esigning/recipient-placement.ts — E-signing: recipient placement
src/server/esigning/remove-envelope-document.ts — Takes a document out of a draft
src/server/esigning/resend-to-recipient.ts — Sends a signer a new link (the old one stops working)
src/server/esigning/resolve-generated-source.ts — Reads the PDF of a live generated document, after the generation read permission
src/server/esigning/resolve-vault-source.ts — Reads the PDF of a live vault document, after the vault read permission
src/server/esigning/resolved-source.ts — E-signing: resolved source
src/server/esigning/retire-recipients.ts — Takes every active recipient that is not in keepIds off the envelope
src/server/esigning/schemas.ts — E-signing: schemas
src/server/esigning/scoped-tx.ts — The client a scoped interactive transaction receives
src/server/esigning/send-envelope.ts — E-signing: send envelope
src/server/esigning/send-signing-email.ts — Emails one signer their link through the mail module
src/server/esigning/set-envelope-delivery.ts — E-signing: set envelope delivery
src/server/esigning/set-envelope-document-visibility.ts — Says who gets the signed copy of one document: everyone on the envelope, or only the signers of that document
src/server/esigning/set-envelope-fields.ts — Replaces every field of a draft
src/server/esigning/set-envelope-recipients.ts — Replaces the signers and CC of a draft
src/server/esigning/signer-colors.ts — E-signing: signer colors
src/server/esigning/signing-base-url.ts — The base for signing links
src/server/esigning/signing-order-map.ts — The wizard's order names mapped to the stored enum
src/server/esigning/source-id-for.test.ts — Tests for source id for
src/server/esigning/source-id-for.ts — The id of the thing an envelope document was made from: the vault document, the generated document, the uploaded file or the SharePoint item
src/server/esigning/update-envelope-draft.ts — Changes the title, company or message of a draft
src/server/esigning/validate-envelope-for-send.ts — Checks a draft against the send rules without changing it
src/server/esigning/void-envelope.ts — Voids a sent or in-progress envelope
src/server/esigning/write-envelope-event.ts — E-signing: write envelope event

## src/server/esigning/public
src/server/esigning/public/access-code-matches.ts — E-signing: access code matches
src/server/esigning/public/access-code.test.ts — Tests for access code
src/server/esigning/public/access-code.ts — The one-time code's limits, plus its functions under one name (each lives in its own file)
src/server/esigning/public/access-mode-label.ts — How a signer reached the document, as the certificate states it
src/server/esigning/public/access-session-cookie.test.ts — Tests for access session cookie
src/server/esigning/public/access-session-cookie.ts — Proof that this browser entered the right one-time code
src/server/esigning/public/access-session-mac.ts — E-signing: access session mac
src/server/esigning/public/activate-next-signers.ts — Moves every queued signer whose turn has come to NOTIFIED and gives each a fresh link (staff can copy it, and the email goes out when the...
src/server/esigning/public/build-certificate-input.ts — E-signing: build certificate input
src/server/esigning/public/build-certificate-pdf.ts — E-signing: build certificate pdf
src/server/esigning/public/build-completion-mail.ts — E-signing: build completion mail
src/server/esigning/public/build-download-url.ts — Completion mail links to the signed PDF stay valid for a week
src/server/esigning/public/certificate-cursor.ts — E-signing: certificate cursor
src/server/esigning/public/certificate-event-label.ts — Plain-English label for each audit event on the certificate
src/server/esigning/public/certificate-id.test.ts — Tests for certificate id
src/server/esigning/public/certificate-id.ts — Public certificate id printed on the certificate, for example OAK-7F3K-29QD
src/server/esigning/public/check-access-session-value.ts — E-signing: check access session value
src/server/esigning/public/check-download-signature.ts — True when the signature matches the artifact and expiry and the expiry has not passed
src/server/esigning/public/check-uploaded-pdf.ts — E-signing: check uploaded pdf
src/server/esigning/public/claim-completion-run.ts — Only one worker stamps and files a completed envelope: the claim moves PENDING to PROCESSING in one conditional update
src/server/esigning/public/code-request-rate.ts — E-signing: code request rate
src/server/esigning/public/consent-text.ts — The consent the signer agrees to before signing
src/server/esigning/public/decline-to-sign.ts — A signer declines with a reason
src/server/esigning/public/decode-signature-png.test.ts — Tests for decode signature png
src/server/esigning/public/decode-signature-png.ts — E-signing: decode signature png
src/server/esigning/public/document-ids-for-copy.ts — Which documents one recipient of the completion mail may be given
src/server/esigning/public/download-link.test.ts — Tests for download link
src/server/esigning/public/download-mac.ts — The signature of a download link: HMAC-SHA256 over the artifact id and the expiry, with a domain prefix so it can never be confused with ...
src/server/esigning/public/draw-line.ts — Draws one line of text (wrapped at WRAP characters) and moves the cursor down
src/server/esigning/public/ensure-room.ts — Starts a new page when the next block would run into the bottom margin
src/server/esigning/public/file-vault-copies.ts — E-signing: file vault copies
src/server/esigning/public/finish-envelope-completion.ts — E-signing: finish envelope completion
src/server/esigning/public/generate-access-code.ts — A six-digit one-time code, zero-padded
src/server/esigning/public/hash-access-code.ts — Salted with the recipient id, so the six digits cannot be looked up from a hash table
src/server/esigning/public/hash-access-token.ts — Lookup key for a signing link
src/server/esigning/public/is-certificate-id.ts — E-signing: is certificate id
src/server/esigning/public/is-my-turn.test.ts — Tests for is my turn
src/server/esigning/public/is-my-turn.ts — E-signing: is my turn
src/server/esigning/public/load-certificate-view.ts — E-signing: load certificate view
src/server/esigning/public/load-completion-bundle.ts — Everything the completion pipeline needs, read through the system ctx of the envelope's workspace
src/server/esigning/public/load-signing-session.ts — E-signing: load signing session
src/server/esigning/public/make-access-session-value.ts — E-signing: make access session value
src/server/esigning/public/mark-completion-failed.ts — Records a failed completion run so the expiry job can retry it
src/server/esigning/public/mask-email.ts — Public pages show a signer's email only in masked form: first letter, then asterisks, then the domain
src/server/esigning/public/new-certificate-id.ts — E-signing: new certificate id
src/server/esigning/public/notify-activated-signers.ts — Emails the link to signers whose turn just came
src/server/esigning/public/notify-completion.ts — E-signing: notify completion
src/server/esigning/public/notify-sender-of-decline.ts — Tells the person who sent the envelope that a signer declined, with the signer's reason
src/server/esigning/public/plan-completion-copies.test.ts — Tests for plan completion copies
src/server/esigning/public/plan-completion-copies.ts — E-signing: plan completion copies
src/server/esigning/public/plan-field-values.test.ts — Tests for plan field values
src/server/esigning/public/plan-field-values.ts — E-signing: plan field values
src/server/esigning/public/public-ctx-for-certificate.ts — The ctx for the public certificate page: a client-link ctx whose linkId is the envelope id
src/server/esigning/public/public-signing-ctx.ts — The ctx for one signer on a signing link: a client-link ctx whose linkId is the recipient id
src/server/esigning/public/read-signed-download.ts — E-signing: read signed download
src/server/esigning/public/read-source-document.ts — The original PDF bytes of one envelope document
src/server/esigning/public/record-consent.ts — Records that the signer agreed to the electronic-signature consent, with the time, IP and browser
src/server/esigning/public/request-access-code.ts — Sends a fresh six-digit code to the signer's email
src/server/esigning/public/resolve-certificate-by-id.ts — CONTRACTS.md section 2: the public certificate check looks an envelope up by its certificate id with the raw client
src/server/esigning/public/resolve-signing-token.ts — CONTRACTS.md section 2: the one sanctioned raw read for a signing link
src/server/esigning/public/sanitize-pdf-text.ts — pdf-lib's standard fonts only encode WinAnsi characters
src/server/esigning/public/send-due-signing-reminders.ts — E-signing: send due signing reminders
src/server/esigning/public/sign-under-lock.ts — E-signing: sign under lock
src/server/esigning/public/signer-ctx.ts — The same client-link ctx with the signer's name as actorName, for audit rows
src/server/esigning/public/signing-link-url.ts — The full signing link for a recipient, rebuilt from the encrypted token
src/server/esigning/public/signing-page-state.test.ts — Tests for signing page state
src/server/esigning/public/signing-page-state.ts — E-signing: signing page state
src/server/esigning/public/stamp-envelope-document.ts — Builds the signed PDF of one envelope document: every filled field is drawn at its position
src/server/esigning/public/stamp-signed-pdf.ts — E-signing: stamp signed pdf
src/server/esigning/public/store-issued-artifact.ts — E-signing: store issued artifact
src/server/esigning/public/submit-signature.ts — E-signing: submit signature
src/server/esigning/public/verify-access-code.ts — E-signing: verify access code
src/server/esigning/public/write-signing-event.ts — E-signing: write signing event

## src/server/generation
src/server/generation/assert-no-missing-placeholders.ts — refuses to finalise while the batch item still lists missing placeholders
src/server/generation/lock-finalised-document.ts — guarded DRAFT to FINALIZED update plus audit entry in one transaction

## src/server/requests
src/server/requests/create-and-send-document-request.ts — creates and sends a request, discarding the draft on send failure
src/server/requests/discard-draft-request.ts — deletes an unsent draft request

## src/server/requests/public
src/server/requests/public/check-upload-ip-limit.ts — per-IP upload rate rule; records the post and returns whether it is within the limit
src/server/requests/public/read-limited-form.test.ts — tests for the above
src/server/requests/public/read-limited-form.ts — Reads a multipart body as FormData, but gives up (null) once more than maxBytes have arrived, whatever the Content-Length header claimed
