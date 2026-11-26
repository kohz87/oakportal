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
