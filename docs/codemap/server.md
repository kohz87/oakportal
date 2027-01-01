# Server services (src/server)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/server/acra
src/server/acra/find-client-company-ids.ts — Service: maps UENs that already belong to live companies to their ids (needs companies:read)
src/server/acra/get-acra-sync-state.ts — Service: reads the workspace's ACRA sync state
src/server/acra/has-acra-data.ts — Service: whether the workspace holds any ACRA data (needs acra:read)
src/server/acra/schemas.test.ts — tests for the ACRA search schema
src/server/acra/schemas.ts — Zod schema for ACRA search input
src/server/acra/search-acra-entities.ts — Service: one page of 50 of the ACRA mirror, by name or UEN prefix search, in the chosen order, with the match count
src/server/acra/search-acra-entities.test.ts — Tests paging, the capped count, sorting and the refusal of people without ACRA read access
src/server/acra/acra-sort-keys.ts — Stored ACRA columns the records page may sort on
src/server/acra/acra-row-select.ts — Every stored ACRA column the page and CSV read
src/server/acra/acra-uen-forms.ts — Trimmed and upper-case forms of a UEN for the ACRA lookup
src/server/acra/build-acra-where.ts — The ACRA name or UEN search filter, shared by page and CSV
src/server/acra/count-acra-matches.ts — ACRA match count: the saved sync count, or a search counted up to a cap
src/server/acra/read-acra-page-rows.ts — One page of ACRA records in sort order, blanks and "na" last
src/server/acra/get-acra-entity.ts — One ACRA record by UEN
src/server/acra/sync/update-companies-best-effort.test.ts — Tests the changed-company count, null on a failed update, and that a lost lock stops the run

## src/server/acra/sync
src/server/acra/sync/acra-sync-config.ts — Fixed ACRA sync settings: hosts, the 27 dataset ids, batch size, timeouts, lock window and the sync's grants
src/server/acra/sync/acra-sleep-override.ts — Reads the ACRA_SYNC_SLEEP_MS override (0 turns the request spacing off) for tests and backfills
src/server/acra/sync/get-acra-dataset-spacing-ms.ts — Pause between dataset downloads: 3 s with an API key, 13 s without
src/server/acra/sync/get-acra-poll-backoff-ms.ts — Wait between polls of a dataset download that is still being prepared (10 s)
src/server/acra/sync/sleep-ms.ts — Resolves after a number of milliseconds
src/server/acra/sync/acra-api-headers.ts — Headers for the data.gov.sg API calls; the x-api-key header only when there is a key
src/server/acra/sync/fetch-acra-json.ts — One GET to the data.gov.sg API with a timeout that covers the body and no redirects (the key must not follow one); returns status and parsed JSON
src/server/acra/sync/fetch-acra-json.test.ts — Regression test: a redirect is an error, so the API key never follows one to another host
src/server/acra/sync/fetch-acra-collection-updated-at.ts — Reads the ACRA collection's lastUpdatedAt from its metadata, or null when it cannot
src/server/acra/sync/is-allowed-acra-download-url.ts — Download host allowlist: https, no credentials or port, data.gov.sg domains or the one S3 bucket path
src/server/acra/sync/is-allowed-acra-download-url.test.ts — Tests the download host allowlist, including a property over other hosts
src/server/acra/sync/request-acra-download-url.ts — Gets one dataset's presigned CSV URL by initiate, then poll, refusing a URL off the allowed hosts
src/server/acra/sync/request-acra-download-url.test.ts — Tests the download URL flow and the download stream with fetch mocked: key placement, polling, refused hosts, no redirects
src/server/acra/sync/open-acra-download-stream.ts — Opens one dataset CSV as a byte stream with no API key and redirects refused
src/server/acra/sync/parse-csv-stream.ts — Streaming RFC 4180 CSV reader over a byte stream; yields objects keyed by the header row
src/server/acra/sync/parse-csv-stream.test.ts — Tests the CSV reader, and a property test: random tables written out and read back in random chunks
src/server/acra/sync/trim-acra-value.ts — Trims a CSV value and cuts it to its column limit
src/server/acra/sync/normalize-csv-date.ts — Turns a DD/MM/YYYY CSV date into YYYY-MM-DD; other text is returned trimmed
src/server/acra/sync/derive-acra-address.ts — Builds the displayed address from the ACRA address parts
src/server/acra/sync/is-dead-entity-status.ts — True for a missing, "na", struck off, deregistered, dissolved or amalgamated status
src/server/acra/sync/is-allowed-entity-type.ts — True for local and foreign companies, the entity types the mirror stores
src/server/acra/sync/map-acra-csv-row.ts — Maps one CSV row to a stored ACRA row; keeps a row whose UEN is a company in the workspace whatever its type or status
src/server/acra/sync/map-acra-csv-row.test.ts — Tests row mapping, the type and status filter, the workspace keep rule, the header check, dates and addresses
src/server/acra/sync/read-acra-iso-date.ts — A stored ACRA date as YYYY-MM-DD, or null for a missing or non-date value such as "na"
src/server/acra/sync/is-later-acra-date.ts — True when an ACRA date is later than a company's stored date, or the company has none
src/server/acra/sync/is-later-acra-date.test.ts — Tests that a company date only moves forward, and the ACRA date reader
src/server/acra/sync/load-acra-api-key.ts — Reads the workspace's enabled ACRA connector API key in memory; null when there is no connector or key
src/server/acra/sync/load-acra-workspace-uens.ts — The upper-case UENs of every company in the workspace, so their ACRA rows are kept
src/server/acra/sync/write-acra-sync-state.ts — Saves part of the sync state row (error, completion, refused drops and counts, acceptance, companies updated) for the run that holds the lock; a run that lost it throws and writes nothing
src/server/acra/sync/claim-acra-sync-lock.ts — Takes the sync lock with one conditional update and returns the run's token: free, or its heartbeat older than 15 minutes
src/server/acra/sync/release-acra-sync-lock.ts — Frees the sync lock only if the run's token still holds it
src/server/acra/sync/make-acra-lock-beat.ts — The run's heartbeat: says still alive on the state row and throws when the token no longer holds the lock
src/server/acra/sync/is-acra-lock-held.ts — True while a sync lock's heartbeat is under 15 minutes old (the sync and the ACRA page use the same rule)
src/server/acra/sync/is-acra-lock-held.test.ts — Property test of the 15-minute heartbeat rule
src/server/acra/sync/acra-lock-lost-error.ts — Error thrown when a run finds that another run took the sync lock over
src/server/acra/sync/commit-acra-snapshot.ts — In one transaction: checks the lock token, refuses no rows, a total under 90% of the count on file or one dataset under 90% of its own last count, deletes the rows this run did not write (stamped with the run id) and saves the state and per-dataset counts; an accepted run is checked against the refused run's counts only for the drops that were listed
src/server/acra/sync/acra-shrunk-error.ts — Error for a run refused for a drop in records; carries every drop found (whole register and each dataset, with both counts) and the rows kept per dataset
src/server/acra/sync/find-shrunk-acra-datasets.ts — Every dataset that kept under 90% of its own last count and more than 10 rows less (down to none kept)
src/server/acra/sync/find-shrunk-acra-datasets.test.ts — Tests the per-dataset drop rule with examples and a property test, and the dataset labels
src/server/acra/sync/read-acra-refused-drops.ts — Reads the saved drops of a refused run (a stored Json), keeping only well-formed entries; a dataset that kept none is a real drop
src/server/acra/sync/read-acra-refused-drops.test.ts — Tests reading the drops, with a property test that the result is always well-formed and stable
src/server/acra/sync/sum-acra-counts.ts — The total of a stored per-dataset counts record
src/server/acra/sync/label-acra-dataset.ts — A dataset's name for people: A to Z or Others
src/server/acra/sync/accept-smaller-acra-register.ts — "Accept the smaller register": after a run refused for a drop, a person with acra:update accepts it for the next run only (the refusal the page showed must still be the one on file); audited with every count, refused with nothing refused or while a sync runs
src/server/acra/sync/lock-company-dates.ts — Locks a live company's row (SELECT ... FOR UPDATE) and returns its two compliance dates
src/server/acra/sync/has-completed-acra-sync.ts — True once a workspace has finished a sync (the daily job syncs only those)
src/server/acra/sync/acra-sync-error-text.ts — Cleaned detail of a failure for the server log only: URLs and the API key are replaced, and the text is cut to 500 characters
src/server/acra/sync/acra-sync-error-text.test.ts — Regression tests: a presigned URL or the API key never reaches the log detail
src/server/acra/sync/acra-sync-error.ts — Failure of the sync with a fixed plain message; the technical detail stays in its cause
src/server/acra/sync/acra-sync-messages.ts — The fixed plain messages a failed sync saves as lastError
src/server/acra/sync/tag-acra-read-errors.ts — Passes a download body through, raising a failed read (a dropped connection) as the download failure so the parser only raises format errors
src/server/acra/sync/to-acra-sync-error.ts — Wraps a failure of one stage with that stage's fixed message; a stopped download says it took too long
src/server/acra/sync/acra-sync-failure-message.ts — The message saved as lastError: the fixed text of an AcraSyncError, else the generic one
src/server/acra/sync/acra-sync-failure-message.test.ts — Regression tests: raw internal errors never become the saved message
src/server/acra/sync/write-acra-batch.ts — Writes one batch of ACRA rows in one transaction: checks the run still holds the lock, deletes the batch's UENs, then inserts them
src/server/acra/sync/to-stored-acra-row.ts — Stored form of a mapped ACRA row: empty optional columns become null, required text stays
src/server/acra/sync/to-stored-acra-row.test.ts — Tests that an empty optional column is stored as null
src/server/acra/sync/get-acra-dataset-spacing-ms.test.ts — Tests the 3 s and 13 s dataset spacing, the poll backoff and the ACRA_SYNC_SLEEP_MS override
src/server/acra/sync/import-acra-dataset.ts — Streams one dataset CSV into the workspace mirror in batches of 2,000 under one download timeout, beating the lock each batch; an empty file or changed columns fail with a plain message
src/server/acra/sync/import-acra-dataset.test.ts — Tests the import: batches and beats, empty or header-only file, renamed column, dropped connection, plain failure messages
src/server/acra/sync/update-companies-from-acra.ts — Moves company last annual return and accounts due dates forward from ACRA (the later-than test is inside the update, after a row lock on the company), one audit entry per changed company, then re-dates deadlines; one failing company is logged and skipped (needs companies:update)
src/server/acra/sync/update-companies-best-effort.ts — Runs the company update without failing the sync and returns how many changed (null when it failed); a lost lock still stops the run
src/server/acra/sync/update-companies-from-acra.test.ts — Tests that one failing company does not stop the rest, the date test is part of each update, and the company is locked before its dates are read
src/server/acra/sync/start-acra-sync.ts — Sync now: checks acra:update, refuses while a sync's heartbeat is fresh, writes an audit entry for the person, then starts a forced system sync in the background (afterAccepting words the audit entry for an accepted smaller register)
src/server/acra/sync/start-acra-sync.test.ts — Tests Sync now: no start without acra:update, refused while the heartbeat is fresh, started after a dead run, audit entry as the person
src/server/acra/sync/sync-acra-workspace.ts — Re-imports one workspace's ACRA mirror under the token lock when the collection changed (or forced); updates companies while still holding it, also when up to date; saves the result or a fixed failure message

## src/server/audit-history
src/server/audit-history/audit-kind-rules.ts — History kinds and the channel and action prefixes that define them
src/server/audit-history/audit-kind-where.ts — Prisma filter for one audit history kind
src/server/audit-history/classify-audit-kind.ts — Classifies an audit row into a history kind
src/server/audit-history/list-audit-for-company.ts — Service: first page of a company's history, as plain rows
src/server/audit-history/list-company-history.ts — Service: a company's history one page at a time with the total, merging its vault, e-signing and logged-call audit rows by time (only the logged, edited and removed entries of calls, meetings and notes)
src/server/audit-history/list-company-history.test.ts — Checks a company's history includes its calls, meetings and notes (and leaves them out without permission)
src/server/audit-history/load-company-resource-ids.ts — ids of a company's vault documents and envelopes the caller may read
src/server/audit-history/list-audit-for-contact.ts — Service: audit history for a contact
src/server/audit-history/list-audit-for-resource.ts — Service: audit history for any resource, filtered by kind
src/server/audit-history/schemas.ts — Zod schemas for audit history input
src/server/audit-history/load-company-communication-ids.ts — The ids of a company's calls, meetings and notes, for putting them in the company history (null when not allowed)
src/server/audit-history/load-company-communication-ids.test.ts — Tests that a company's call ids are given only to someone who may read communication or audit.
src/server/audit-history/audit-resource-where.ts — One resource's history filter, shared by list and count
src/server/audit-history/count-audit-for-resource.ts — How many history rows a resource has
src/server/audit-history/count-audit-for-contact.ts — How many history rows a contact has

## src/server/auth
src/server/auth/assert-password-not-reused.ts — Refuses a password equal to the current one or any of the last five kept
src/server/auth/change-password.ts — checks the current password with the format-aware verifyPassword
src/server/auth/dummy-hash.ts — Dummy hash for constant-time unknown-email sign-in
src/server/auth/normalize-email.ts — Lower-cases emails
src/server/auth/password-history-limit.ts — How many past password hashes are kept and checked, and the reuse message
src/server/auth/password-rules.test.ts — Tests for password rules
src/server/auth/password-rules.ts — Password rules (min 12, number, upper, lower, 72 bytes)
src/server/auth/peek-reset-email.ts — Email behind a live reset link, or null
src/server/auth/record-password-history.ts — Keeps the hash of a newly set password and drops all but the newest five
src/server/auth/record-sign-in-failure.ts — Records a failed sign-in attempt: one audit row (written by the system as "Failed sign-in") in every active workspace the person belongs to, none for an unknown email
src/server/auth/request-password-reset.ts — Service: issue reset token and email it
src/server/auth/reset-password.ts — Service: set password from token (single use)
src/server/auth/reset-ttl.ts — Reset link lifetime (30 min)
src/server/auth/schemas.ts — Zod schemas for sign-in, reset, new password
src/server/auth/sign-in.ts — verifies either hash format; on an Argon2 success, re-hashes with bcrypt and stores it
src/server/auth/sign-out.ts — Service: revoke session by token
src/server/auth/start-session.ts — startSession(): what every successful sign-in does in one transaction (forget attempts, give back the global slot, lastLoginAt, session, SIGN_IN audit); method password or microsoft
src/server/auth/upgrade-password-hash.ts — inside the sign-in transaction, swaps an Argon2 hash for bcrypt and writes the PASSWORD_HASH_UPGRADED audit

## src/server/auth/microsoft
src/server/auth/microsoft/exchange-code.ts — exchangeCode(): trades the authorization code for the id_token (client secret and PKCE verifier; no redirect followed; fixed error text)
src/server/auth/microsoft/find-microsoft-user.ts — findMicrosoftUser(): existing active staff of a workspace with sign-in on, by account id (oid), else by sign-in name for a first link; refuses unknown, inactive and linked-elsewhere; never creates a user
src/server/auth/microsoft/finish-microsoft-sign-in.ts — finishMicrosoftSignIn(): the callback: 404 on the public surface, global slot, state, code exchange, id_token check, per-account limit, user, session cookie; every refusal is one fixed message; an audit row once a global slot is held
src/server/auth/microsoft/flow-cookie-options.ts — flowCookieOptions(): httpOnly, SameSite=Lax, callback path only, ten minutes, Secure from the site's scheme
src/server/auth/microsoft/flow-cookie.ts — type of what the flow cookie carries (state, nonce, verifier, tenant, client, redirect URI, next)
src/server/auth/microsoft/jwks-for-tenant.ts — jwksForTenant(): the tenant's signing keys from Microsoft, kept per tenant by jose
src/server/auth/microsoft/link-microsoft-account.ts — linkMicrosoftAccount(): stores the oid at a first sign-in (only while none is stored) and writes MICROSOFT_ACCOUNT_LINKED
src/server/auth/microsoft/load-sign-in-connector.ts — loadSignInConnector(): the sign-in entry of each workspace (effectiveSignInEntry), across workspaces; off, or "mismatch" when tenant or client differ; the secret is the one of the lowest connector id
src/server/auth/microsoft/login-redirect.ts — loginRedirect(): back to /login?ms=<message key> with the flow cookie cleared
src/server/auth/microsoft/microsoft-constants.ts — paths, flow cookie name and audience, limits, scope and the fixed login-page messages
src/server/auth/microsoft/microsoft-sign-in-available.ts — microsoftSignInAvailable(): whether the login page shows the Microsoft button (sign-in on and an address Microsoft accepts)
src/server/auth/microsoft/pkce-challenge-of.ts — pkceChallengeOf(): S256 challenge of a PKCE verifier
src/server/auth/microsoft/random-url-safe.ts — randomUrlSafe(): 32 random bytes as URL-safe text (state, nonce, verifier)
src/server/auth/microsoft/read-flow-cookie.ts — readFlowCookie(): the flow from the cookie, or null when missing, forged, for another purpose or expired
src/server/auth/microsoft/redirect-base-of.ts — redirectBaseOf(): the origin Microsoft returns to (trusted host, https or localhost), else null
src/server/auth/microsoft/refuse-microsoft-sign-in.ts — refuseMicrosoftSignIn(): writes SIGN_IN_FAILED with a fixed reason into each workspace passed in (with none it only logs, no audit row); never throws
src/server/auth/microsoft/sign-flow-cookie.ts — signFlowCookie(): the flow as a signed ten-minute token with its own audience
src/server/auth/microsoft/sign-in-connector.ts — types of the sign-in connector (tenant, client, secret, workspaces) and of its lookup result
src/server/auth/microsoft/start-microsoft-sign-in.ts — startMicrosoftSignIn(): /auth/microsoft/start: answers 404 on the public surface, checks, makes state, nonce and PKCE, sets the flow cookie, redirects to Microsoft
src/server/auth/microsoft/assert-microsoft-may-enter.ts — assertMicrosoftMayEnter(): a Microsoft session may only switch into a workspace with sign-in on (called by switchWorkspace)
src/server/auth/microsoft/verify-id-token.ts — verifyIdToken(): signature (RS256, tenant keys), issuer, audience, expiry, nonce, tenant and guest checks; returns oid and the sign-in name
src/server/auth/microsoft/guest-account-error.ts — GuestAccountError: the id_token is for a guest account
src/server/auth/microsoft/describe-failure.ts — describeFailure(): error class and code (never its text) for the log
src/server/auth/microsoft/sign-in-redirect-uri.ts — signInRedirectUri(): the redirect URI to register in Entra, as sign-in builds it (from the site's https or localhost address when the request host cannot be used), or null
src/server/auth/microsoft/sign-in-redirect-uri.test.ts — signInRedirectUri: own host, the site's https address from a LAN address, null without one
src/server/auth/microsoft/app-url-origin.ts — appUrlOrigin(): the origin of the site's address when it is https or localhost, else null
src/server/auth/microsoft/public-surface-refusal.ts — publicSurfaceRefusal(): a 404 for the sign-in routes on the public surface, else null
src/server/auth/microsoft/sign-in-workspaces-cache.ts — the short-lived in-memory answer of loadSignInWorkspaces (workspace ids only) and its 30 second life
src/server/auth/microsoft/load-sign-in-workspaces.ts — loadSignInWorkspaces(): the workspaces where Microsoft sign-in is on, kept 30 seconds (or read fresh when asked)
src/server/auth/microsoft/microsoft-session-allowed.ts — microsoftSessionAllowed(): a Microsoft session needs a linked account and sign-in on for its workspace (a workspace the kept answer lacks is looked up fresh once before refusing)
src/server/auth/microsoft/assert-sign-in-matches-other-workspaces.ts — assertSignInMatchesOtherWorkspaces(): sign-in switched on must use the same tenant and client ID as any other active workspace's sign-in entry (plain field error)
src/server/auth/microsoft/effective-sign-in-entry.ts — effectiveSignInEntry(): the one rule for a workspace's sign-in entry (its Microsoft 365 connector, switch on, secret present, tenant a GUID); used by sign-in (every workspace) and by the check when a connector changes (this workspace before and after the change, and the other workspaces)

## src/server/communication
src/server/communication/list-communications.ts — Service: lists communications of live companies, newest first
src/server/communication/log-communication.ts — Service: logs a communication, or proposes it when an agent calls
src/server/communication/propose-communication.ts — Creates a pending proposal for an agent-logged communication
src/server/communication/schemas.ts — Zod schemas and channel and direction lists for communications
src/server/communication/communication-where.ts — The communication list filter, shared by list, count and sort keys
src/server/communication/count-communications.ts — How many communications a list holds
src/server/communication/list-communication-keys.ts — The sort fields of every matching communication, for a column sort

## src/server/companies
src/server/companies/add-officer.ts — Service: adds an officer to a company
src/server/companies/add-shareholder.ts — Service: adds a shareholder to a company
src/server/companies/assert-contact-exists.ts — Checks a linked contact exists in the workspace
src/server/companies/assert-company-live.ts — Throws when the company is missing or soft-deleted (guards child-row edits)
src/server/companies/assert-owner-is-member.ts — Refuses an owner id that is not an active member of the workspace
src/server/companies/assign-company-owner.ts — Service: assigns the company owner
src/server/companies/audit-json.ts — Converts a value for an audit before/after column
src/server/companies/build-company-proposal-fields.ts — One newCompany. proposal field per value that is set, ACRA-sourced ones labelled as such
src/server/companies/change-company-name.ts — Service: changes a company name, records the old name as a dated former name (no overlap, not before incorporation) and sets its own former-name columns, audited; a name held only in the company columns is first kept as a former-name row
src/server/companies/company-filter-where.ts — Builds the company list where clause (name, UEN, former names, owner, stage)
src/server/companies/company-stage-counts.ts — Service: counts companies per stage
src/server/companies/convert-value.ts — Makes a value plain (BigInt and Decimal to string)
src/server/companies/create-company.ts — Service: creates a company with optional address, paid-up capital, officers, shareholders and charges in one transaction (rejects a duplicate UEN or a non-member owner)
src/server/companies/end-officer.ts — Service: ends an officer's appointment
src/server/companies/remove-officer-end.ts — Service: takes back an officer's end date that is still to come
src/server/companies/find-company-clash.ts — The reason a new company cannot use this UEN or name (live, recycle bin, same name), or null
src/server/companies/get-company.ts — Service: one company with related records and owner name; linked contacts (names, and the email and phone to use at this company) only with contacts:read, else a count
src/server/companies/get-first-financial-year.ts — Service: the year of a company's first financial year end (stored period, else derived)
src/server/companies/get-screening-summary.ts — possible-match companies, high-risk count and whether any screening has run, for the Screening and KYC card
src/server/companies/id-number-fields.ts — Turns a plain ID number into the stored encrypted, hash, prefix and last-four columns
src/server/companies/in-office-where.ts — The database filter for officers in office on a day (today by default); the same rule as isInOffice
src/server/companies/link-officer-contact.ts — Links an officer with no contact to one, inside the caller's transaction, audited for both
src/server/companies/same-person/load-same-person.ts — What a company's pages ask about its people, who was said to be one lately, and what this person may do
src/server/companies/same-person/load-person-entries.ts — The posts and holdings of a company as the question "Same person?" reads them
src/server/companies/same-person/join-same-person.ts — "Yes, one person": links all entries of two people to one contact, checked again under the company's lock, with its history
src/server/companies/same-person/undo-same-person.ts — Takes a join back from its history entry, with the contact that was made for it
src/server/companies/same-person/joined-schema.ts — What the history keeps of a join, so that it can be undone
src/server/companies/same-person/list-people-joined.ts — The joins of the last 30 days that still stand
src/server/companies/same-person/list-drafts-of-join.ts — The draft envelopes made since a join with that person as a signer
src/server/companies/same-person/contact-for-person.ts — The contact of a person whose entries have none: found by number and name, else made
src/server/companies/same-person/is-contact-unused.ts — Whether nothing holds a contact and nobody worked on it since it was made
src/server/companies/same-person/lock-company-people.ts — The lock everybody takes who links a company's posts and holdings to contacts
src/server/companies/list-companies.ts — Service: lists companies with filters, paging and stage counts
src/server/companies/load-acra-prefill.ts — Reads the local ACRA mirror (no network) to prefill a new company, only for a caller with acra:read
src/server/companies/load-company-verification.ts — Whether an ACRA record (with ACRA's own status) or a saved BizFile backs a company, with dates; marks an unreadable source not checked and an empty ACRA copy
src/server/companies/merge-company-proposal.ts — Merges the agent values over the ACRA prefill and lists which keys came from ACRA
src/server/companies/pick-fields.ts — Picks named fields from a row for audit snapshots
src/server/companies/pick-primary-details.test.ts — Tests for pick-primary-details
src/server/companies/pick-primary-details.ts — Picks each contact's first email and phone from sorted contact details
src/server/companies/remove-shareholder.ts — Service: removes a shareholder
src/server/companies/restore-company.ts — Service: restores a soft-deleted company
src/server/companies/schemas.ts — Zod schemas and enum lists for all company services
src/server/companies/set-company-address.ts — Service: sets a company address of a given type
src/server/companies/set-company-stage.ts — Service: moves a company to a new stage
src/server/companies/soft-delete-company.ts — Service: soft-deletes a company; refused while an envelope of it is out for signing
src/server/companies/assert-no-envelopes-out.ts — Refuses to delete a company with envelopes out for signing, and names them
src/server/companies/to-plain.ts — Makes a row safe to return (BigInt and Decimal become strings)
src/server/companies/update-company.ts — Service: updates company fields, and optionally owner, registered address and paid-up capital, in one transaction (and a changed first financial year as a confirmed period); clearing a set year end needs a reason (5 to 200 characters) that goes into the audit entry; an optional guard runs first in the write's transaction
src/server/companies/without-id-secrets.ts — Removes ID number ciphertext and hash from a row
src/server/companies/write-company-address.ts — Writes a current address inside a transaction (history kept, optional skip when unchanged)
src/server/companies/full-address-of.ts — One-line Singapore address from address parts
src/server/companies/write-company-owner.ts — Changes a company owner inside a transaction, with its audit entry
src/server/companies/write-confirmed-period.ts — Writes a confirmed financial period inside a transaction (cap, overlap and audit rules)
src/server/companies/assert-period-rules.ts — The rules every stored financial period follows (order, 18 months, not before incorporation, no overlap)
src/server/companies/move-first-period-start.ts — Moves the stored first period's start to a changed incorporation date, or refuses on that field
src/server/companies/save-share-capital-line.ts — Saves one share capital line's shares and amount by id (class, currency and flags kept), or adds the first line
src/server/companies/list-director-fees.ts — A company's directors' fees, newest year first
src/server/companies/save-director-fees.ts — Adds or changes one year's directors' fees; the audit names the year, not the amount
src/server/companies/remove-director-fees.ts — Removes one year's directors' fees
src/server/companies/write-first-financial-year.ts — Confirms the first financial period (incorporation date to the chosen year's year end), replacing the stored first period
src/server/companies/write-paid-up-capital.ts — Saves the paid-up ordinary-share line the Add and edit company forms use
src/server/companies/write-share-capital.ts — Creates or updates a share capital line inside a transaction and refreshes paid-up capital Removes ID number ciphertext and hash from a row

## src/server/contacts
src/server/contacts/add-contact-company-detail.ts — adds an email or phone used for one company; contacts update and companies read, audited
src/server/contacts/add-contact-detail.ts — Service: adds an email, phone, website or other detail to a contact
src/server/contacts/canonical-text.ts — Lower-cases and strips accents and punctuation for name matching
src/server/contacts/id-number-key.ts — What a stored ID number is compared by: its stored hash, where the last four characters show a number; nothing is decrypted
src/server/contacts/id-number-key.test.ts — Tests and a property test for idNumberKey
src/server/contacts/with-person-keys.ts — Adds what groupSamePerson compares: number, and the name and number of the linked contact
src/server/contacts/collect-duplicate-pairs.test.ts — Tests for collectDuplicatePairs
src/server/contacts/collect-duplicate-pairs.ts — Pure: finds duplicate contact pairs from loaded rows
src/server/contacts/count-contacts.ts — live contact count for the Companies and Contacts subtitles
src/server/contacts/find-contact-by-email.ts — The live contact holding an email, and whether its name is the one given
src/server/contacts/for-each-unordered-pair.ts — Visits every unordered pair of items
src/server/contacts/comparable-value.ts — Normalizes email and phone values for comparison
src/server/contacts/contact-fingerprint.ts — Hash of a contact's content, used to detect changes
src/server/contacts/create-contact.ts — Service: creates a contact with an encrypted ID number and optional email/phone details in one transaction; a concurrent duplicate ID gives ConflictError
src/server/contacts/decided-candidate-ids.ts — Finds duplicate candidates already ruled out as NOT_DUPLICATE while both records are unchanged
src/server/contacts/duplicate-pair-key.ts — Stable key for a pair of contact ids
src/server/contacts/find-duplicate-contacts.ts — Service: finds contacts that may be the same person or company, minus ruled-out pairs
src/server/contacts/get-contact-merge-summaries.ts — Service: the records of a possible merge side by side (name, masked ID, emails, phones, companies, created date)
src/server/contacts/from-response/contact-from-answers.ts — The details of a contact in the answers of a form, by what each question fills in
src/server/contacts/from-response/contact-from-answers.test.ts — A person, a company, the sender's name, what is not taken, and countries
src/server/contacts/from-response/country-of-answer.ts — The country a contact stores for "Singapore" or "Singaporean", or null
src/server/contacts/from-response/create-contact-from-response.ts — Service: makes the contact with the ID number of the response, and links the response to it
src/server/contacts/from-response/create-contact-from-response.test.ts — What is taken over, and that no second contact is made for a linked response
src/server/contacts/from-response/list-contact-responses.ts — Service: the newest form responses, or those a search finds, with whether each has its contact
src/server/contacts/from-response/load-response-contact.ts — Service: what one form response gives for a new contact; the clear ID number is for the server alone
src/server/contacts/from-response/response-contact.ts — Type: what a form response gives for a new contact, its ID number masked
src/server/contacts/get-contact.ts — Service: one contact with its details, linked companies and the companies details are tied to (company names need companies:read)
src/server/contacts/group-contacts-by.ts — Groups contacts by a key
src/server/contacts/hide-decided-candidates.test.ts — Tests for hideDecidedCandidates
src/server/contacts/hide-decided-candidates.ts — Drops candidates ruled out by a stored decision while fingerprints still match
src/server/contacts/identity-fingerprint.ts — Hash of a contact's identity at the time of a duplicate decision
src/server/contacts/link-contact-to-company.ts — Service: links a contact to a company under a role (audits contact and company)
src/server/contacts/link-key.ts — Key identifying a company link by company and role
src/server/contacts/list-contact-form-links.ts — KYC/CDD forms offered to one contact, with submission date
src/server/contacts/list-contact-roles.ts — current officer roles and shareholdings of a contact, by company
src/server/contacts/list-contacts.ts — Service: lists contacts (of one company when given) with masked ID numbers, nationality and active company links; search also matches an exact ID number by hash
src/server/contacts/list-duplicate-pairs.ts — Service: open duplicate pairs, master record on the left
src/server/contacts/load-company-label.ts — what to call the company a detail is tied to, beside a value shown from it
src/server/contacts/load-contact-company-links.ts — Active company links (id, name) for a batch of contacts; names need companies:read
src/server/contacts/merge-contact-details.ts — Moves live details of merged contacts to the master, folding duplicates and keeping one primary per type and company
src/server/contacts/merge-contact-id-number.ts — Gives the master a source's ID number if it has none and clears every source's ID columns
src/server/contacts/merge-contact-references-forms.test.ts — Tests that a contact merge moves response links
src/server/contacts/screening/add-contact-screening.ts — Records what a check of a contact found (Admin only)
src/server/contacts/screening/decide-contact-screening.ts — Rules out or confirms a possible match, once (Admin only)
src/server/contacts/screening/list-contact-screenings.ts — Every screening result of a contact, newest first, with names
src/server/contacts/screening/list-screening-statuses.ts — How each of several contacts stands after their own results
src/server/contacts/screening/may-record-screening.ts — Whether a person may add results and decide: the Admin role, no agent
src/server/contacts/screening/screening-schemas.ts — What a result and a decision must have
src/server/contacts/screening/screening-status.test.ts — Tests that an open possible match is never shown as clear
src/server/contacts/screening/screening-status.ts — Not run, Clear, Possible match or Match, from all results of a contact
src/server/contacts/screening/standing-result.ts — The result that counts among all: an open possible match, else the newest
src/server/contacts/merge-contact-references.ts — Re-points officer, shareholder, charge-holder, note and other references and pinned signers from merged contacts to the master
src/server/contacts/merge-contacts.ts — Service: merges contacts into a master (needs contacts:delete) and records the merge
src/server/contacts/move-response-contacts.ts — keeps each response's shown contact across a merge
src/server/contacts/order-pair-by-master.test.ts — Tests for orderPairByMaster
src/server/contacts/order-pair-by-master.ts — Puts the record that stays (more company links, then older) on the left of a duplicate pair
src/server/contacts/record-duplicate-decision.ts — Service: records that two contacts are or are not duplicates
src/server/contacts/remove-contact-detail.ts — Service: soft-deletes a contact detail
src/server/contacts/rethrow-unique-conflict.test.ts — Tests for rethrowUniqueConflict
src/server/contacts/rethrow-unique-conflict.ts — Turns a Prisma unique violation (P2002) into a ConflictError
src/server/contacts/reveal-id-number.ts — Service: decrypts and returns an ID number (needs contacts:update), with an audit row that holds the required reason
src/server/contacts/schemas.ts — Zod schemas for all contact services, including create-time details
src/server/contacts/shared-identity-ids.ts — Ids of contacts that share an identity value with another
src/server/contacts/count-by.ts — Counts items per non-empty key
src/server/contacts/shares-a-value.ts — True when two value sets share an entry
src/server/contacts/snapshot-of.ts — Contact snapshot for a merge record, without secrets or any ID digits
src/server/contacts/unlink-contact-from-company.ts — Service: ends a contact's company links (audits contact and company)
src/server/contacts/update-contact-detail.ts — edits a detail's value and purpose; contacts update, audited
src/server/contacts/update-contact.ts — Service: updates a contact, re-encrypting a changed ID number; an optional guard runs first in the write's transaction
src/server/contacts/write-contact-row.ts — Writes one contact, its details and the audit entry inside the caller's transaction

## src/server/screening
src/server/screening/check-state.test.ts — Tests for it
src/server/screening/check-state.ts — How far the newest check of a name is, or why it gave no result
src/server/screening/contact-search-details.test.ts — Tests for it and the words for it
src/server/screening/contact-search-details.ts — What Sentroweb is asked for a contact; what is unclear is left out
src/server/screening/decide-company-screening.ts — Rules out or confirms the company's own possible match, once (Admin only)
src/server/screening/get-contact-check-state.ts — The same as check-state for the page of one contact
src/server/screening/get-screening-overview.ts — All the Screening tab shows: statuses, reports, a check under way
src/server/screening/list-live-report-ids.ts — Which filed reports this person can open
src/server/screening/list-screening-candidates.ts — Whom the Run check dialog offers, with what each search uses
src/server/screening/load-screening-controls.ts — What an Admin needs to run a check and look at a match, null for others
src/server/screening/load-screening-subjects.ts — Whom a check from a page can search, with why somebody can't be
src/server/screening/load-sentroweb-settings.ts — The address and sign-in from Setup, Connectors, for the server only
src/server/screening/run/check-one-name.ts — Searches one name and saves what was found or why not; sent searches are marked first
src/server/screening/run/end-lost-runs.ts — Ends runs whose worker is gone; a search that may be paid is never repeated
src/server/screening/run/file-report.ts — Files a report as a document in the Screening folder, linked to its contact
src/server/screening/run/finish-run.ts — Ends a run, with why it stopped early
src/server/screening/run/hold-run.ts — Locks a run for a write, and fails when it is no longer ours
src/server/screening/run/keep-result.ts — Saves a result with its report, or without it when it can't be filed
src/server/screening/run/run-screening-queue.ts — Works through waiting checks, one process at a time
src/server/screening/run/run-taken-error.ts — The error of a worker that lost its run
src/server/screening/run/save-result.ts — Saves one result, all or nothing; clear only with its report
src/server/screening/run/store-report.ts — Keeps the PDF in the storage
src/server/screening/run/update-company-screening.ts — Sets how the company itself stands after all its checks
src/server/screening/run/work-on-run.ts — One run: signs in once and searches its names; the first failure ends it
src/server/screening/screened-people.test.ts — Tests that each person is listed once
src/server/screening/screened-people.ts — Officers in office and present shareholders, each once, and whom a check covers
src/server/screening/screening-run-schemas.ts — What a check and a decision on a company must have
src/server/screening/searched-by-text.ts — "Searched by name and country (Malaysia).", never the date of birth itself
src/server/screening/sentroweb/asks-extra-step.ts — Whether the page asks for a code or captcha
src/server/screening/sentroweb/assert-nothing-sent.ts — Fails when the page asked or searched before our press
src/server/screening/sentroweb/at-most.ts — Waits a limited time for closing down
src/server/screening/sentroweb/call-label.ts — The name of a call for the log, unknown ones are "other"
src/server/screening/sentroweb/count-titles.ts — The hits the headings say
src/server/screening/sentroweb/describe-form.ts — How the form is built, for that log
src/server/screening/sentroweb/does-answer-fit.ts — Whether the answer is for exactly this search
src/server/screening/sentroweb/export-report.ts — Sentroweb's own PDF of the result, or null
src/server/screening/sentroweb/fill-form.ts — Fills in the form and reads it all back before SEARCH
src/server/screening/sentroweb/go-to.ts — Opens a page of Sentroweb
src/server/screening/sentroweb/is-at.ts — Whether the browser stands on a page
src/server/screening/sentroweb/is-record.ts — Whether a value is an object with fields
src/server/screening/sentroweb/is-search-on.ts — Whether SEARCH can be pressed
src/server/screening/sentroweb/launch-browser.ts — Starts Chrome with only a few harmless server settings
src/server/screening/sentroweb/note-response.ts — Notes what Sentroweb answered
src/server/screening/sentroweb/open-search-form.ts — Opens an empty form that is ready, signing in again at most once
src/server/screening/sentroweb/open-sentroweb-session.ts — Starts a browser, signs in, checks the credits and gives the session
src/server/screening/sentroweb/plain-text-of.ts — A value as short plain text, or null
src/server/screening/sentroweb/press-box.ts — Presses the label of a box
src/server/screening/sentroweb/press-country.ts — Presses the one option with exactly this name
src/server/screening/sentroweb/press-in-dialog.ts — Presses CANCEL or CONFIRM in the cost box
src/server/screening/sentroweb/press-search.ts — Presses SEARCH and confirms a cost of exactly 1 credit
src/server/screening/sentroweb/quiet-page.ts — Loads the page afresh so that it can't search later
src/server/screening/sentroweb/read-balance.ts — The credits, once the page's number is real
src/server/screening/sentroweb/read-box.ts — Whether a box is ticked, or not there
src/server/screening/sentroweb/read-download.ts — The downloaded file, if it is a PDF
src/server/screening/sentroweb/read-sentroweb-answer.test.ts — Tests that nothing doubtful reads as clear
src/server/screening/sentroweb/read-sentroweb-answer.ts — Clear, possible match or error, never clear by default
src/server/screening/sentroweb/run-search.ts — One search, from an empty form to the report
src/server/screening/sentroweb/run-step.ts — Runs a step and logs which one failed, without private words
src/server/screening/sentroweb/selectors.test.ts — Tests the selectors on the recorded pages
src/server/screening/sentroweb/selectors.ts — Every address, selector and text of Sentroweb's pages: the one file to mend when they change
src/server/screening/sentroweb/sendable-search.ts — What of a search goes into the form
src/server/screening/sentroweb/sentroweb-error.ts — The error of a check: its code, whether the search was sent, and its cost if known
src/server/screening/sentroweb/session-types.ts — The signed-in browser window every step works on, and what its page asked and was told
src/server/screening/sentroweb/set-boxes.ts — Ticks and unticks the boxes and reads them back
src/server/screening/sentroweb/set-country.ts — Chooses the country and reads it back
src/server/screening/sentroweb/set-date-of-birth.ts — Types the date of birth and reads it back
src/server/screening/sentroweb/shut-down-browser.ts — Ends the browser, by force if needed, and removes its folder
src/server/screening/sentroweb/sign-in.ts — Signs in once and gives the balance
src/server/screening/sentroweb/sign-out.ts — Signs out through the menu
src/server/screening/sentroweb/throw-if-stopped.ts — Ends the step when the check was stopped
src/server/screening/sentroweb/to-sentroweb-match.ts — One hit with only the fields that are kept
src/server/screening/sentroweb/types.ts — Settings, search, answer and session of a check
src/server/screening/sentroweb/unexpected-error-kind.test.ts — Tests that no words of a page get into the log
src/server/screening/sentroweb/unexpected-error-kind.ts — A browser error in fixed words for the log
src/server/screening/sentroweb/verify-boxes.ts — Fails when a box does not stand as wanted
src/server/screening/sentroweb/verify-details.ts — Fails when country or date of birth differ
src/server/screening/sentroweb/verify-name.ts — Fails when the name differs
src/server/screening/sentroweb/wait-for-cost.ts — Waits for the cost box, or a search that is free
src/server/screening/sentroweb/wait-for-titles.ts — Waits for the answer and the headings of the result
src/server/screening/sentroweb/wait-for.ts — Looks again until there is something, time is up or it is stopped
src/server/screening/sentroweb/wanted-boxes.ts — How every box must stand for a search
src/server/screening/sentroweb/was-maybe-sent.ts — After a failure: whether the search may have been sent
src/server/screening/sentroweb/watch-traffic.ts — Notes what the page asks Sentroweb
src/server/screening/start-screening-run.ts — Queues a check of up to ten names (Admin only, one at a time for each page)
src/server/screening/subject-types.ts — A name with what is searched, and what the page is told of it
src/server/screening/with-runs.ts — Checks with the state of their run

## src/server/relationships
src/server/contacts/values-by-contact.ts — Email and phone values grouped by contact
src/server/contacts/merge-contacts-guard-rows.ts — conditional touch of the contact rows (new)
src/server/contacts/merge-contacts-id-guard.ts — refuses agent merges that would move an ID number (new)
src/server/contacts/merge-contacts-version.ts — hash of contact rows, emails, phones and company links (new)
src/server/forms/assert-id-field-stays-encrypted.ts — Refuses a change that would stop an ID number question counting as one (mapping, type, key or label), so answers stay encrypted
src/server/forms/asked/apply-asked-question.ts — A stored question as a FormField row, so every reader of questions works on it: wording and choices as asked, layout and mapping from today's question; ID numbers in the wording masked
src/server/forms/asked/asked-question.ts — The shape of one question as stored with a response (FormSubmission.askedQuestions)
src/server/forms/asked/build-asked-questions.ts — The questions of a form as stored with a new response: label, type, choices and section markers, in order; leaves out questions a rule hid and nobody answered
src/server/forms/asked/count-reworded-answers.ts — How many responses answered a question under another wording than its new one, and how many have no wording stored
src/server/forms/asked/describe-rewording.ts — What a save changes in the wording of a question or its choices, for the audit entry and the builder's note; null when it reads the same; ID numbers masked
src/server/forms/asked/kept-choices.ts — The choices stored with a response: all of a short list, only those picked of a long one, with the number left out
src/server/forms/asked/leftover-question.ts — A question made from the key of an answer whose question is gone and has no wording stored; its type is read from the answer
src/server/forms/asked/load-edited-questions.ts — For a response with no stored wording: the questions the audit log says were reworded later, and whether others may have been
src/server/forms/asked/load-form-questions.ts — The questions of a form today, in order, with the choices of their linked lists filled in
src/server/forms/asked/maybe-reworded-while-answering.ts — Whether an answered question was changed after the person's draft was started or their page was opened, for the soft note on a new response
src/server/forms/asked/questions-touched-since.ts — The questions of a form changed after a moment, by themselves or through their linked list
src/server/forms/asked/read-asked-questions.ts — Reads the wording stored with a response; null when there is none; never throws on odd data
src/server/forms/asked/removed-questions-title.ts — The words "Questions no longer on the form"
src/server/forms/asked/response-questions.test.ts — Tests (example and property): the wording, choices and order asked are kept, and every answer belongs to one question whatever happened to the form
src/server/forms/asked/response-questions.ts — responseQuestions: the one reader of what a response was asked, for the page, PDF, list, export, mail and automations; questions no longer on the form apart
src/server/forms/asked/rewording-note.test.ts — Tests: rewordingNote, describeRewording
src/server/forms/asked/rewording-note.ts — The builder's note after an answered question was reworded: how many answers keep the old wording
src/server/forms/asked/same-wording.ts — True when two question texts read the same apart from spaces and capitals
src/server/forms/asked/strings-under-key.ts — The text values under one key of a stored JSON object
src/server/forms/asked/wording-notes.ts — The two notes on a response: this question was edited after its answer, and some may have been
src/server/forms/asked/wording-rule-keys.ts — The rule settings that belong to a question's wording and are stored with a response
src/server/forms/export/export-columns.test.ts — Tests (example and property): an answer under another wording gets its own column, and every answer is in exactly one
src/server/forms/question-changed-error.ts — The error for a question somebody else changed since the panel was opened
src/server/forms/question-version.test.ts — Tests: questionVersion, requireQuestionUnchanged
src/server/forms/question-version.ts — A fingerprint of everything the builder edits on a question; moving a question does not change it
src/server/forms/require-question-unchanged.ts — Refuses a save when the question is not the one the panel was opened with
src/server/forms/update-unchanged-question.ts — Writes a question only when nobody saved it since it was read, so of two saves at once the second is refused
tests/integration/forms-answer-wording.test.ts — Integration test: a response keeps the wording it answered everywhere, removed questions, notes on older responses, and two people editing one question
src/server/forms/rules/assert-no-new-blank-answers.test.ts — Test: assertNoNewBlankAnswers
src/server/forms/rules/assert-no-new-blank-answers.ts — Refuses a rule with a blank answer unless the stored rule already had it
src/server/forms/rules/list-blank-condition-answers.ts — Lists the leaves of a show or hide rule that compare against an empty answer
src/server/forms/same-text.test.ts — Test: sameText
src/server/forms/same-text.ts — True when two stored texts differ only in edge spaces and line-break style
src/server/relationships/list-shared-addresses.ts — Service: addresses used by two or more companies
src/server/relationships/list-shared-people.ts — Service: contacts linked to two or more companies
src/server/relationships/normalize-address.ts — Comparison key for addresses

## Phase 3: documents (vault, requests, templates, generation)

src/server/generation/add-document-comment.ts — Adds an open comment to a generated document
src/server/generation/assert-draft-document.ts — Only drafts can be rendered or edited. A finalised document must be unlocked first
src/server/generation/assert-not-out-for-signing.ts — Refuses to unlock or change a document that sits in an envelope that is out for signing
src/server/generation/batch-status-rollup.test.ts — tests for batch status rollup
src/server/generation/batch-status-rollup.ts — A batch is COMPLETED when every item is generated, PARTIAL when some are, and DRAFT before any
src/server/generation/title-without-company.ts — The title of a document where the company is said already: without company and date
src/server/generation/title-without-company.test.ts — Property test: takes off what buildDocumentTitle put on, and nothing else
src/server/generation/build-document-title.test.ts — tests for build document title
src/server/generation/build-document-title.ts — The title of a new document: "Appointment of Corp Sec - Kopi Lane Holdings - 27 Nov 2026"
src/server/generation/claim-batch-item.ts — A claim older than this is treated as abandoned (the render process stopped), so the item can be tried again
src/server/generation/contact-person.ts — A company contact as a person in a list; the role is how the contact relates to the company. A company contact shows its UEN.
src/server/generation/count-generated-documents.ts — How many generated documents are in each status (of one company or batch when given)
src/server/generation/failure-message.ts — The text shown for a failed item: app errors say what went wrong; anything else gets a plain line
src/server/generation/file-data-uri.ts — A stored image as a data URI for the letterhead band, or null when there is no image
src/server/generation/finalise-generated-document.ts — Locks the document, files a copy of its PDF in the company's vault (source GENERATED) and, inside the lock, queues its SharePoint filing
src/server/generation/find-missing-placeholders.test.ts — tests for find missing placeholders
src/server/generation/find-missing-placeholders.ts — Keys with no text in the data, resolved the way the renderer resolves them. A blank value counts as missing
src/server/generation/find-pdf-file-id.ts — The stored PDF to show: signed copy, its own PDF, then the vault copy (never for a draft)
src/server/generation/find-signed-at.ts — When a document was signed, as the person may see it: needs e-signing read and ignores dates before the last unlock
src/server/generation/find-signed-envelope.ts — When a generated document was signed and its current signed PDF, for people who can read e-signing; none when an older text was signed
src/server/generation/generate-batch-item.ts — Validates then renders one item, then refreshes the batch status. The UI calls this once per item, in order
src/server/generation/get-generated-document.ts — One generated document with its company, template, author names, comments and whether it is a Word file
src/server/generation/load-signed-dates.test.ts — Tests the signed dates of a list of generated documents
src/server/generation/load-signed-dates.ts — Signed dates for a list of generated documents, by the rules of find-signed-at, without a query per document
src/server/generation/load-pdf-hashes.ts — The fingerprint of the PDF each generated document has now
src/server/generation/load-current-signings.ts — The newest completed envelope that signed the text each document has now; the one rule for "signed"
src/server/generation/load-current-signings.invariants.test.ts — Tests which signing counts, for any order of joining, unlocking and signing
src/server/generation/list-generated-documents.ts — One page of generated documents, last changed first or sorted by a column; one batch's documents when a batch is given. Search matches the title, the company name or the template name; each with its company ID and signed date
src/server/generation/generated-sort-keys.ts — The generated documents columns that sort the list
src/server/generation/sort-generated-ids.ts — The ids of one page of generated documents in a column's order
src/server/generation/find-generation-company.ts — One live company in the Generate wizard's company shape, or null; for the ?companyId= link
src/server/generation/list-generation-sources.ts — What the Generate wizard offers: active templates with the keys each needs (its library sections too), their version and sections, presets and companies
src/server/generation/load-active-templates.ts — The chosen templates in the order given. Any that are deleted, inactive or an Oakcloud Word template stop the batch, naming the template
src/server/generation/load-batch-item-context.ts — One batch item with its batch, generated document and every template of the batch as it was when the batch started. The document must have a company
src/server/generation/batch-field-specs.ts — One field type per typed value, merged over the batch templates that ask for it
src/server/generation/needed-template-keys.ts — The keys an agent or automation gives for a template, library sections included, less company fields and sections only a person can switch on
src/server/generation/list-needed-keys.ts — Those keys for several templates, by id, also as they are once the text of the resolutions is given
src/server/generation/keys-to-give.ts — The keys to give for a template, by whether the text of its resolutions is given
src/server/generation/load-document-paper.ts — The page size, margins and letterhead a made document prints on
src/server/generation/load-running-letterhead.ts — The header and footer a workspace's documents print on every page, for the sheets on the screen
src/server/generation/load-contact-details.ts — Each contact's e-mail and phone, by contact id: general first, else one kept for a company.
src/server/generation/load-generation-companies.ts — The chosen companies in the order given. Any that are deleted or missing stop the batch
src/server/generation/load-left-blank.ts — The details of people a document prints nothing for, from its generation record; those of a contact by name only for somebody who may read contacts
src/server/generation/load-letterhead-chrome.ts — The running header and footer for a letterhead, with its images embedded
src/server/generation/load-letterhead.ts — The workspace letterhead when it is switched on, otherwise null
src/server/generation/load-live-document.ts — A generated document that has not been deleted, in the caller's workspace
src/server/generation/load-page-size.ts — The page size a document prints on: its own, else (older documents) its template's, else A4
src/server/generation/load-oak-doc-company-extras.ts — The company details Oakcloud templates print beyond the standard data: the registered address in parts, the main and second business activities, the auditor, and the first financial year end. Returns the printed values and the date behind the year end.
src/server/generation/load-oak-doc-fill.ts — What one company's Word document is filled with: the same snapshot the other templates use (company record, primary contact, firm, current directors and shareholders), the batch's typed values for the template's custom fields, and who is generating it.
src/server/generation/load-oak-doc-people.ts — The people a Word template's lists print, from the company record: its contacts, its current officers, and (for an engagement letter) the signers and authorised representatives chosen on the agreement. E-mail and phone are each person's primary ones; ID
src/server/generation/load-partials.ts — The library sections of the workspace, handed to the template renderer for {{> name}}, without the mistakes of an old conversion
src/server/generation/load-template-data.ts — template data for one company, from the same snapshot and builder the preview uses
src/server/generation/mark-item-failed.ts — Records a render failure on the item. Only the message is stored, never the stack
src/server/generation/officer-person.ts — An officer as a person in a list: role in words, masked ID number, the linked contact's primary e-mail and phone.
src/server/generation/officer-select.ts — The officer columns a Word template's lists read (the ID number only as its stored prefix and last four).
src/server/generation/plan-batch-items.test.ts — tests for plan batch items
src/server/generation/plan-batch-items.ts — One item per company and template, companies first, in the order picked
src/server/generation/print-document-pdf.test.ts — Tests that an older document keeps its letterhead where it stood
src/server/generation/print-document-pdf.ts — Prints document HTML to PDF bytes with page size and letterhead, storing nothing
src/server/generation/read-generated-pdf.ts — The PDF of a generated document (signed copy, stored PDF, vault copy, else printed on the spot) for the preview and the download route
src/server/generation/read-page-margins.test.ts — tests for read page margins
src/server/generation/read-page-margins.ts — Margins in millimetres from the letterhead JSON. Missing or invalid sides fall back to the defaults
src/server/generation/read-placeholder-keys.test.ts — tests for read placeholder keys
src/server/generation/read-placeholder-keys.ts — Placeholder keys from a template's stored JSON. Entries are plain strings or objects with a "key" string
src/server/generation/refresh-batch-status.ts — Sets the batch status from its items' statuses
src/server/generation/render-batch-item.ts — Renders one draft to PDF and keeps the file; a person or the generate_document act
src/server/generation/render-word-batch-item.ts — Generates one draft from an Oakcloud Word template: the Word file is read from storage (checked against its checksum), filled with the company's data, kept as the document's Word file, and turned into a PDF when LibreOffice is installed. Without it the document is
src/server/generation/load-word-fill.ts — Everything an Oakcloud Word template is filled with for one company, for making the draft and for its seal before it is made
src/server/generation/representative-person.ts — An authorised representative as the agreement pinned it (name, role, and the e-mail and phone copied when it was drafted).
src/server/generation/schemas.test.ts — Tests for batch master values
src/server/generation/schemas.ts — Schemas of the generation services, including the list's filters, IDs and page
src/server/generation/set-document-comment-status.ts — Resolves a comment or reopens it. Resolving records who did it and when
src/server/generation/short-company-name.ts — "Kopi Lane Holdings Pte. Ltd." to "Kopi Lane Holdings", for titles and file names
src/server/generation/start-generation-batch.ts — Starts a batch: one draft document and one batch item per company and template, each draft taking a copy of the template's SharePoint folder route. Nothing is rendered yet; a person or the generate_document act
src/server/generation/start-page-batch.ts — Starts the batch of Generate documents once for its page (sendKey) and its saved draft, at the version the page shows: a second press, window or lost answer makes no second batch
src/server/generation/unlock-generated-document.ts — Puts a finalised document back to draft. The reason is required and goes into the audit entry; closes a waiting SharePoint filing
src/server/generation/validate-batch-item.ts — Checks the placeholders of one item against its company and the batch values. Missing ones become diagnostics; a person or the generate_document act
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
src/server/requests/public/run-client-upload.ts — skips the per-IP limit when there is no IP.
src/server/requests/public/upload-rate-key.ts — rate-limit key for a link
src/server/requests/public/upload-rate-rule.ts — uploads per link per hour
src/server/requests/request-expiry.test.ts — tests for request expiry
src/server/requests/request-expiry.ts — when a request link expires (30 days after the later of due date and send)
src/server/requests/request-resource.ts — Document requests are checked against the vault permission
src/server/requests/request-status-types.ts — States as the database stores them (ClientRequestStatus and DocumentRequestItemStatus)
src/server/requests/request-summary.ts — Request summary
src/server/requests/resolve-request-recipients.ts — The chosen people, each with the address the link goes to
src/server/requests/schemas.ts — Input rules for document requests. Dates arrive as yyyy-mm-dd and are stored as UTC midnight of that day
src/server/requests/partial-send-error.ts — error thrown when a document request reached some recipients and not others, carrying the request id and who was and was not emailed
src/server/requests/send-document-request.ts — Marks a draft request as sent and emails each recipient the link
src/server/requests/send-request-reminder.ts — Sends a reminder about the items still waiting
src/server/requests/settle-request-after-receipt.ts — Moves the request to the status its checklist now implies, and records who resolved it. Returns the new status
src/server/requests/summarize-request-items.test.ts — tests for summarize request items
src/server/requests/summarize-request-items.ts — How many checklist items are received, and the percentage for the progress bar
src/server/requests/unique-text.ts — Trims each value, drops empty ones and removes repeats, keeping the first order
src/server/ssic/archive-ssic-code.ts — Service: archives an SSIC code
src/server/ssic/create-ssic-code.ts — Service: adds an SSIC code to the workspace list
src/server/ssic/import-ssic-codes.ts — Service: loads SSIC codes in bulk (add, update, restore) with one audit entry
src/server/ssic/list-ssic-codes.ts — Service: lists SSIC codes with search, active or archived, and counts
src/server/ssic/restore-ssic-code.ts — Service: restores an archived SSIC code
src/server/ssic/schemas.ts — Zod input schemas for the SSIC list services
src/server/ssic/search-ssic-codes.ts — Service: searches active SSIC codes by code or description for the company picker
src/server/ssic/update-ssic-code.ts — Service: changes an SSIC code or its description
src/server/templates/archive-partial.ts — One section to the recycle bin, through moveToBin
src/server/templates/archive-template.ts — soft-deletes a template with audit
src/server/templates/check-word-template-file.ts — "ready", "missing", "mismatch" or "unread" for a Word template's file, for lists. The checksum is checked, but a good result is remembered for ten minutes. Generation always re-reads and re-checks the file itself.
src/server/templates/check-word-template-needs.ts — What a Word template needs that Oakportal cannot fill yet, read from the file itself when it is in storage (so sections and agreement slots show), else from the template's field list. Empty when it is ready.
src/server/templates/count-templates.ts — counts all live templates (needs templates read)
src/server/templates/create-partial.ts — creates a section with a unique reference name
src/server/templates/create-template.ts — Creates a Word template in the caller's workspace. Without content the template starts empty
src/server/templates/assert-linked-print.ts — Refuses to publish a template while a section of the library it takes in holds a link that can't print
src/server/templates/duplicate-template.ts — Independent copy of a template at version 1, with new section ids; a Word template's file is copied to a stored file of its own
src/server/templates/prepare-template-save.ts — prepareTemplateWrite with the questions of the template's library sections; every template save uses it
src/server/templates/free-partial-name.ts — The next free reference name
src/server/templates/copy-template-name.ts — "Copy of <name>", cut to 200 characters
src/server/templates/copy-template-name.test.ts — Tests for it
src/server/templates/ensure-unsupported-tags.ts — The control tags of a Word template that Oakportal cannot fill yet. They are kept in the template's Word-file record when the file is imported or replaced; a template imported before that is read from its file once and the answer saved. Without the file, the field
src/server/templates/read-unsupported-tags.ts — The control tags of a Word template, and whether they are known for sure
src/server/templates/find-word-template-states.ts — The Oakcloud Word templates among the given ones (or all live ones), by id. The database filters on the one key, so the editor JSON of ordinary templates is never loaded.
src/server/templates/get-letterhead.ts — the workspace letterhead or null
src/server/templates/get-partial.ts — one live section or NotFound
src/server/templates/get-template.ts — One live template with its editor JSON, or NotFoundError
src/server/templates/insert-partial.ts — section insert, its first version and audit in the caller's transaction
src/server/templates/insert-template.ts — Inserts a template, its first version and its audit entry in the caller's transaction
src/server/templates/letterhead-image-uri.ts — letterhead image as a data URI
src/server/templates/letterhead-print.ts — letterhead for the PDF renderer
src/server/templates/list-presets.ts — presets with their template ids in order
src/server/templates/list-templates.ts — Live templates in the caller's workspace, newest edits first, marking Oakcloud Word templates. The HTML body is not loaded
src/server/templates/lock-template.ts — locks one template row until the transaction ends, so two saves cannot both pass the page check
src/server/templates/prepare-template-write.clauses.test.ts — Tests that a section's repeat takes no question from the template
src/server/templates/require-version-unchanged.ts — refuses a write when the version changed since the page loaded
src/server/templates/load-company-snapshot.ts — one company, its officers, shareholders, primary contact and firm name as a snapshot (the single source of template data)
src/server/templates/load-company-details.ts — GST, activities, auditor, address in parts, first year end, share classes, directors' fees and the last year end, for templates
src/server/templates/load-partial-map.ts — loads sections and the sections they reference
src/server/templates/load-preview-contact.ts — primary contact name, e-mail and phone
src/server/templates/load-preview-snapshot.ts — sample company, officers, shareholders and contact
src/server/templates/decide-preview-sections.ts — Which sections the preview prints before anything is ticked, for the sample company
src/server/templates/margins-of.ts — page margins from stored JSON or defaults
src/server/templates/normalize-preset-name.ts — normalized preset name
src/server/templates/partial-preview-html.ts — section filled with the sample company
src/server/templates/partial-usage.ts — Counts the templates that print each section, also through another one or as a standard resolution; on request also templates in the recycle bin
src/server/templates/prepare-template-write.ts — What a save stores next to the editor JSON: the sanitized source HTML (tokens kept as written) and the
src/server/templates/read-word-template-download.ts — The Word file of a Word template, for the download on its Setup page. Checked against its checksum, and every download is audited. Also the file of an older version.
src/server/templates/read-word-template-file-state.ts — The Word file of an Oakcloud Word template, read from storage and checked against the checksum recorded with it. "missing": no usable record, or the file is not in storage. "mismatch": the file is there but is not the one recorded (a changed or damaged file "unread": it could not be read just now, which says nothing about the file.
src/server/templates/render-template-pdf.ts — renders a template to PDF with sample data and letterhead
src/server/templates/preview/kept-previews.ts — The PDFs just made for a tab, in memory
src/server/templates/preview/keep-preview.ts — Keeps a PDF that was just made for two hours, for a tab to open
src/server/templates/preview/keep-preview.test.ts — Tests: two hours, five for each person, 100 MB together, and a timer that lets go
src/server/templates/preview/find-preview.ts — A kept preview, for the person who made it
src/server/templates/replace-word-template-file.ts — Replaces the Word file of an Oakcloud Word template with an uploaded one. The file must be a real Word document (a zip with word/document.xml). Its checksum and size are worked out here, never taken from the browser, and its field tags are read from the Keeps the new version; refuses when the page is out of date.
src/server/templates/require-person-writer.ts — Template and section changes are made by a signed-in person, never by an agent. Returns the user id
src/server/templates/save-letterhead.ts — saves the letterhead (sanitized, images stored)
src/server/templates/save-preset.ts — creates or updates a preset and its items
src/server/templates/scan-failures.ts — When each Word template file (by storage key and checksum) last failed to be read or scanned, so a bad file is not rescanned on every list view.
src/server/templates/schemas.ts — A tiptap document. Only the root shape is checked here; the renderer ignores unknown nodes
src/server/templates/store-letterhead-image.ts — checks and stores a PNG or JPEG letterhead image
src/server/templates/template-document-counts.ts — documents generated per template, for the Documents column
src/server/templates/templates-using-partial.ts — the same for someone who may read templates
src/server/templates/unique-partial-name.ts — maps a duplicate name to a conflict
src/server/templates/update-partial.ts — saves a section (with no wording sent, the draft is published); refuses when the page is out of date; refuses a rename while in use (after the page check); refuses an empty section; saves at the same moment wait their turn; keeps the new version
src/server/templates/update-template.ts — saves a template and keeps the new version; refuses when the page is out of date; saves at the same moment wait their turn
src/server/templates/library/load-section-wordings.ts — The wording of sections that are about to go into a template; refuses by name one that is gone, still a Word file, only old text, or a scope of work with a place to sign
src/server/templates/template-as-sections.ts — A template as its page and preview show it: old resolutions and loose text as sections; writes nothing
src/server/templates/require-template-words.ts — Refuses a text that would take words away, and sections that are on without their words, by name
src/server/templates/automations-losing-resolutions.ts — The automations that are on and would stop when a template has no place for resolutions any more
src/server/vault/add-vault-tag.ts — Adds a tag to a document. The tag is found by name within the document's company
src/server/vault/assert-person-write.ts — Agents (Score, MCP) cannot change vault documents directly. Their writes would need a proposal, and the vault
src/server/vault/assert-vault-company.ts — The company must exist and be live in the workspace (the caller's scope applies)
src/server/vault/assert-vault-contacts.ts — Every contact id must exist in the workspace
src/server/vault/build-snippet.test.ts — tests for buildSnippet
src/server/vault/build-snippet.ts — text snippet around a search term
src/server/vault/build-upload-pages.ts — Page rows for a new file. Images count as one page; Word and Excel files have no pages here
src/server/vault/create-vault-rows.ts — Writes the Document, its ProcessingDocument, pages, contact link, history and audit in one transaction
src/server/vault/load-known-id-ends.ts — First character and last four of the non-NRIC/FIN ID numbers a generated document may print, for masking its page text
src/server/vault/decide-vault-duplicate.ts — Records what a person decided about a suspected duplicate
src/server/vault/delete-vault-document.ts — Moves a document to the bin. Its file and history stay until the bin is emptied
src/server/vault/detect-vault-file.ts — Detects the real type from the bytes. Only PDF, PNG, JPEG, DOCX and XLSX are accepted
src/server/vault/discard-orphan-vault-document.ts — bins a vault upload whose request item could not be marked received
src/server/vault/discard-stored-file.ts — Removes a StoredFile row and its bytes after the document rows could not be saved; keeps both while something points at the row
src/server/vault/duplicate-status-for.test.ts — tests for duplicate status for
src/server/vault/duplicate-status-for.ts — The duplicate state a decision leaves the document in
src/server/vault/find-duplicate-by-hash.ts — The oldest live document with the same file bytes (SHA-256), or null
src/server/vault/find-vault-snippets.ts — first matching page and snippet per document for Search inside
src/server/vault/get-vault-document-file.ts — The stored bytes of a live document, after the read permission and the workspace scope. Used by the file route
src/server/vault/get-vault-document-summary.ts — One vault document as a list_documents-shaped row (masked name, company, status, financial summary) for the get_document tool; needs vault read
src/server/vault/get-vault-document.ts — One vault document with everything its screen shows: pages, tags, links, contacts, duplicates and history
src/server/vault/image-size.ts — Size in pixels of a PNG or JPEG. Zero when the header cannot be read; the file is still kept
src/server/vault/is-inline-mime.ts — PDFs and images open in the browser; Word and Excel files are downloaded instead
src/server/vault/jpeg-size.test.ts — tests: SOI, an APP0 segment (length 16), then a baseline SOF0 frame header for 320 wide and 200 high
src/server/vault/jpeg-size.ts — Walks the JPEG segments to the first frame header (SOF0..SOF15, without DHT, JPG and DAC) and reads its size
src/server/vault/link-vault-document.ts — Links two live vault documents (for example a purchase order to its invoice)
src/server/vault/list-vault-contact-options.ts — Contacts for the contact picker of a document. Limited to 200 names, alphabetical
src/server/vault/list-vault-documents.ts — The vault queue: documents of the active workspace, filtered by queue status, category, company, tag and text
src/server/vault/load-company-names.ts — Company names for the given ids (live companies only), keyed by id
src/server/vault/load-financial-summaries.ts — financial review state, vendor, number, date and total per document (replaces load-financial-statuses.ts, now deleted)
src/server/vault/load-processing-rows.ts — Processing records of the given documents, keyed by document id
src/server/vault/load-vault-contacts.ts — People and corporate contacts linked to a document
src/server/vault/load-vault-document-row.ts — loads a vault document row; fallback uses the shared processing fields and stored file hash
src/server/vault/load-vault-duplicates.ts — Duplicate state of a document: the copy it was matched to, the copies that point at it, and the decisions taken
src/server/vault/load-vault-history.ts — The latest 100 history lines of a document, newest first, and whether older ones were left out. Client uploads have no user and read "Client"
src/server/vault/load-vault-history.test.ts — Tests the 100 line limit and that a longer history says so
src/server/vault/load-vault-links.ts — Links between this document and other vault documents, in either direction
src/server/vault/load-vault-pages.ts — Load vault pages
src/server/vault/load-vault-status-counts.ts — Count per queue tile, following the search, category and company filters but not the status
src/server/vault/load-vault-tags.ts — Tags on one document, oldest first
src/server/vault/png-size.test.ts — tests for png size
src/server/vault/png-size.ts — Reads width and height from the IHDR chunk. Returns null when the bytes are not a PNG
src/server/vault/queue-status-label.test.ts — tests for queue status label
src/server/vault/queue-status-label.ts — The queue wording for a pipeline state, as the mockup shows it; Approved once the reading is approved
src/server/vault/read-pdf-page.ts — Size, rotation and text of one PDF page
src/server/vault/read-pdf-pages.ts — Reads page count and per-page text with pdf.js (legacy build, runs without a worker on the server)
src/server/vault/read-pdf-text.test.ts — tests for read pdf text
src/server/vault/read-pdf-text.ts — Page text as it is stored: NUL bytes (which Postgres text cannot hold) and runs of white space are removed
src/server/vault/record-vault-event.ts — One history line for a vault document. Call inside the transaction that made the change
src/server/vault/remove-vault-tag.ts — Takes a tag off a document. The tag itself stays for other documents
src/server/vault/resolve-upload-links.ts — Checks the company, contact and request item ids inside the workspace. A request item fixes the company to the
src/server/vault/restore-vault-document.ts — Takes a document back out of the bin
src/server/vault/schemas.ts — Schemas of the vault services, including the list's filters and IDs
src/server/vault/set-vault-deleted.ts — Soft-deletes (deleted = true) or restores (deleted = false) a document. Files and history are kept
src/server/vault/sha256-hex.ts — Sha256 hex
src/server/vault/sync-vault-contact-links.ts — Makes the document's contact links match contactIds: adds the new ones and removes the rest
src/server/vault/unlink-vault-document.ts — Removes a link that touches this document. A link from another document is not reachable from here
src/server/vault/update-vault-document.ts — Changes the name, category, sub-category, company and contact links of a live document
src/server/vault/upload-vault-document.ts — Files one document into the vault. Order: permission, detect the real type, check links, hash and read pages,
src/server/vault/vault-constants.ts — Accepted vault file kinds and their MIME types. The kind is detected from the bytes, never from the file name
src/server/vault/vault-db.ts — The scoped client, or the scoped transaction client inside a write. Helpers accept either
src/server/vault/vault-list-where.test.ts — tests for vault list where
src/server/vault/vault-list-where.ts — The Prisma where for the vault list (latest versions, not deleted; status, category, company, tag, IDs and text)
src/server/vault/vault-status-groups.ts — Queue filter groups of pipeline states, the filter keys, and the state a document with no processing record shows as
src/server/vault/vault-types.ts — Vault types
src/server/vault/filed-copy-processing-data.ts — fields of the processing record for copies filed outside upload
src/server/vault/filed-copy-processing-data.test.ts — tests for filedCopyProcessingData
src/server/vault/pdf-worker-url.test.ts — checks the worker address points at a real file
src/server/vault/pdf-worker-url.ts — file address of the pdf.js worker so PDF reads work under Next

## src/server/esigning
src/server/esigning/accept-placements.test.ts — Tests which AI proposals are kept and where date boxes go
src/server/esigning/accept-placements.ts — Keeps the AI's signature proposals that are known, on the page and not overlapping, and adds date boxes
src/server/esigning/access-mode-for.ts — The access mode a signer gets
src/server/esigning/activate-recipient.ts — Gives a signer a fresh link (the old one stops working), marks them notified, and notes on the event a link staff share
src/server/esigning/add-always-cc.ts — adds the always-CC addresses as CC rows, skipping any already on the envelope
src/server/esigning/add-envelope-document.ts — Adds one PDF to a draft envelope (vault, generated with a PDF stored first if needed, upload, or a SharePoint copy), with boxes on its signature blocks for the signers already there; a person or the prepare_envelope act
src/server/esigning/agent-envelope-delivery.test.ts — Tests agent envelope delivery stays in step with the wizard defaults
src/server/esigning/agent-envelope-delivery.ts — The delivery settings an agent envelope starts with: wizard defaults, but by email
src/server/esigning/agent-envelope-title.ts — The envelope title from its documents, by the wizard rule
src/server/esigning/ask-for-placements.test.ts — Tests the AI call's time limit, unreadable files and documents without text
src/server/esigning/ask-for-placements.ts — Sends the documents' page text and signers to the AI and returns its proposals, auditing counts first
src/server/esigning/assert-draft-envelope.ts — Only a draft can be edited; a sent envelope is changed by voiding it or correcting a signer
src/server/esigning/assert-documents-seen.ts — Refuses a page that showed other documents than the envelope holds now
src/server/esigning/assert-envelope-state.ts — Throws a conflict unless the envelope is in one of the allowed statuses
src/server/esigning/assert-recipient-links.ts — E-signing: assert recipient links
src/server/esigning/auto-place-layout.test.ts — Tests for auto place layout
src/server/esigning/auto-place-layout.ts — E-signing: auto place layout
src/server/esigning/auto-place-signature-fields.ts — Puts a signature (and a date) for each signer on the last page of each document where they have no signature, never moving or covering placed fields and leaving documents with signature blocks of their own alone; a person or the prepare_envelope act
src/server/esigning/build-placement-messages.test.ts — Tests the placement prompt: refs, masked ID numbers, text limit
src/server/esigning/build-placement-messages.ts — The AI messages for signature placement, within the text limit, with ID numbers masked
src/server/esigning/build-signing-link.test.ts — Tests for build signing link
src/server/esigning/build-signing-link.ts — E-signing: build signing link
src/server/esigning/count-by-tab.ts — Counts for the six tabs from counts by status
src/server/esigning/count-envelope-badges.ts — Envelopes waiting on a signer and declined envelopes (the Needs attention tab), for the tab and dock badges
src/server/esigning/create-envelope-draft.ts — E-signing: create envelope draft with the always-CC addresses; a person or the prepare_envelope act
src/server/esigning/deliver-signer-link.ts — Delivers one waiting signer's link and reports what really happened (emailed, maybe sent, failed, to share, not waiting)
src/server/esigning/ensure-pdf-upload.ts — E-signing: ensure pdf upload
src/server/esigning/envelope-draft-digest.ts — Fingerprint of everything a send depends on, to refuse an approved send of a changed draft
src/server/esigning/find-free-block.ts — where a new signature block goes on a page without covering a box already there
src/server/esigning/list-signer-email-companies.ts — which signers' emails are kept for another company than the envelope's (needs esigning:create and contacts:read)
src/server/esigning/group-text-lines.test.ts — Tests grouping PDF text into lines
src/server/esigning/group-text-lines.ts — Groups PDF text items into lines, keeping columns apart
src/server/esigning/load-draft-cc.ts — the live CC rows of a draft, in the shape the recipients save takes
src/server/esigning/parse-placement-reply.test.ts — Tests reading the AI's placement reply, bad JSON included
src/server/esigning/parse-placement-reply.ts — Reads the AI's placement reply, dropping bad items
src/server/esigning/placement-notice.test.ts — Tests the auto-place result lines
src/server/esigning/placement-notice.ts — The line shown after Auto-place signature block, including when a default AI connector is needed
src/server/esigning/placement-types.ts — Types of the AI signature placement
src/server/esigning/place-waiting-fields.ts — Places the boxes of a draft that waited for its signers, once and never over a person's, as "Auto-place signature block" does it
src/server/esigning/read-place-notes.ts — What a draft made ready elsewhere notes of its places to sign
src/server/esigning/read-page-lines.test.ts — Tests reading PDF text with positions
src/server/esigning/read-page-lines.ts — The text lines of a PDF's last pages with positions, as the page is seen
src/server/esigning/record-mail-problem.ts — Records on the envelope trail a mail that failed, may have been sent, or stayed in the outbox, giving back the reminder hour when asked
src/server/esigning/event-mail-outcome.test.ts — Tests reading mail outcomes from events
src/server/esigning/event-mail-outcome.ts — Reads the mail kind (invitation, reminder, resend, completion, decline notice, older completion-without-links summaries), "may have been sent", the address of a completion copy, "not emailed", "no download links", "no sender to tell", "sender could not be looked up", "only handed to staff" and "was in fact the invitation" from a signing event
src/server/esigning/record-mail-outcome.ts — Writes to the envelope's trail whether a signing, decline or completion email went, was not emailed because email is not set up, had no active sender to go to, or was in fact the invitation (a completion mail also says when it had no download links); gives back the reminder hour when asked
src/server/esigning/record-mail-outcome.test.ts — Tests the recorded outcomes
src/server/esigning/completion-failure-reason.ts — A stored completion error as a line a person can act on
src/server/esigning/completion-failure-reason.test.ts — Tests that raw error text never reaches the screen
src/server/esigning/completion-state.ts — Whether a completed envelope's files are being made, ready or failed, and when the next try is
src/server/esigning/completion-state.test.ts — Tests each completion state
src/server/esigning/next-completion-try-at.ts — The next half hour, when the expiry job can try again
src/server/esigning/retry-envelope-completion.ts — Service: staff make a failed envelope's signed files again (esigning:update, audited at start and end, same claim)
src/server/esigning/retry-envelope-completion.test.ts — Tests permission, state, claim and audit of the retry
src/server/esigning/expires-at-from-days.test.ts — Tests expiry from days
src/server/esigning/expires-at-from-days.ts — The expiry moment, counted in days from sending
src/server/esigning/next-reminder-at.test.ts — Tests the one-hour reminder rule
src/server/esigning/next-reminder-at.ts — When a signer can next be reminded (at most once an hour)
src/server/esigning/release-reminder-slot.ts — Gives a signer's hour back after a mail that did not go out
src/server/esigning/claim-reminder-slot.ts — Takes one signer's hour before a reminder or resend is mailed (bulk, single and daily job share it)
src/server/esigning/envelope-status-label.ts — Wording of each envelope status, as the mockup shows it
src/server/esigning/envelope-tabs.test.ts — Tests for envelope tabs
src/server/esigning/envelope-tabs.ts — E-signing: envelope tabs
src/server/esigning/find-links-to-clear.ts — The recipients of a draft whose contact or officer link does not belong to the company the draft is moving to
src/server/esigning/find-recipients-with-history.ts — Which of these recipients already have a trail: audit events, email deliveries or filled field values
src/server/esigning/find-send-problems.test.ts — tests the send problems, including the signature rules and a lapsed expiry date
src/server/esigning/find-send-problems.ts — The blocking rules a draft must pass before sending (each document needs a signature, each signer needs one somewhere, an access code needs an email, the expiry has not lapsed), and the snapshot they and the warnings read
src/server/esigning/check-generated-sources.ts — An envelope's documents, each with why it cannot be sent as it stands, a vault file in the recycle bin and a letter with the wrong scope of work included
src/server/esigning/find-file-by-hash.ts — The stored PDF with a given fingerprint
src/server/esigning/hold-draft-envelope.ts — Locks an envelope that must still be a draft, before its documents change
src/server/esigning/lock-envelope-sources.ts — Locks an envelope's generated documents in id order, before the envelope
src/server/esigning/signed-source-problem.ts — Why a generated document no longer matches the PDF added to an envelope, in words
src/server/esigning/signed-source-problem.test.ts — Tests that only the final, unchanged PDF passes
src/server/esigning/find-send-warnings.test.ts — Tests the warnings before sending for characters no font can print
src/server/esigning/find-send-warnings.ts — Warnings before sending: names, titles and emails with characters no font can print (not blocking)
src/server/esigning/first-active-signers.test.ts — Tests for first active signers
src/server/esigning/first-active-signers.ts — E-signing: first active signers
src/server/esigning/fix-email-and-resend.ts — Corrects a signer's email then delivers the link; says whether the old link still works
src/server/esigning/fix-recipient-email.ts — rotates the token, clears the access code, the consent and saved progress, and bumps the session version, all read again under the signing lock.
src/server/esigning/generate-certificate-id.test.ts — Tests for generate certificate id
src/server/esigning/generate-certificate-id.ts — Letters and digits without the look-alikes (0, O, 1, I, L)
src/server/esigning/get-envelope-document-file.ts — The original PDF of one envelope document
src/server/esigning/get-envelope.ts — one envelope for its page and the wizard; includes the PDF run state, who is mailed as the sender, issued file names and event actors; each recipient carries accessCodeLocked, nextReminderAt, linkAvailable, sessionVersion and, for staff only, lastReminderAt (never the link); events say whether the signer was signed in to Oakportal
src/server/esigning/get-issued-artifact-file.ts — The bytes of an issued artifact for download, under the name the envelope page lists it by
src/server/esigning/get-recipient-link.ts — requires a person and `esigning:update`. Audits that the link was shown to staff.
src/server/esigning/hash-signing-token.ts — SHA-256 hex of a link token: the only form used to look a link up
src/server/esigning/is-envelope-tab.ts — E-signing: is envelope tab
src/server/esigning/kept-text.ts — Trimmed text up to max characters
src/server/esigning/list-envelopes.ts — E-signing: list envelopes, with what a search matched and, for the list screen, signers, documents, dates and reminders (the rows and tab counts also follow a Company text)
src/server/esigning/list-parted-signers.ts — The signers of a draft who were one person when it was made and are two now, until somebody looked
src/server/esigning/confirm-signers.ts — "The signers are right": notes it in the envelope's history
src/server/esigning/list-officer-groups.ts — the company's current officer ids grouped by person, in officer order (needs companies:read)
src/server/esigning/list-pinned-signers.ts — the workspace's pinned signers with their email for the company (needs esigning:create and contacts:read)
src/server/esigning/load-envelope-follow-ups.ts — signers, latest activity, stage date, next reminder, whether to offer Remind and documents of listed envelopes, names masked, one query per kind of data
src/server/esigning/load-envelope-follow-ups.test.ts — Tests what the latest activity says about its mail, the query count, when Remind is offered and that no token or address is carried
src/server/esigning/envelope-event-dates.ts — when each envelope was first sent and last declined, from its events
src/server/esigning/envelope-event-dates.test.ts — tests the first sent and last declined date
src/server/esigning/envelope-stage-date.ts — the Sent, Completed, Voided, Declined or Expired date that matches a status
src/server/esigning/envelope-stage-date.test.ts — tests each status and a missing date
src/server/esigning/envelope-next-reminder.ts — when the daily job will next remind a signer of an envelope, mirroring its skips
src/server/esigning/envelope-next-reminder.test.ts — tests the skips, the mail-off rule and the expiry reminder
src/server/esigning/load-envelope-document-list.ts — the files of listed envelopes, with why one cannot be opened
src/server/esigning/load-envelope-document-list.test.ts — tests order, access reasons and masked names
src/server/esigning/load-unsent-reminder-recipients.ts — signers with a reminder recorded while email was not set up
src/server/esigning/load-unsent-reminder-recipients.test.ts — tests the one query for unsent reminders
src/server/esigning/get-envelope-closure.ts — who closed a voided, declined or expired envelope, when and why
src/server/esigning/copy-envelope-as-draft.ts — copies a completed or closed envelope into a new draft with the current always-CC addresses added (create permission, audited); no links, signatures, events or issued files
src/server/esigning/copy-envelope-source.ts — reads and verifies one source document for the copy, or says why not
src/server/esigning/build-envelope-search-where.ts — The envelope list search: title, company, current recipient, file names (left out when the search holds an ID number) and the short reference
src/server/esigning/load-envelope-match-lines.ts — The masked document and recipient names a search matched, for envelopes whose title does not hold the text
src/server/esigning/build-envelope-search-where.test.ts — Tests for it
src/server/esigning/list-company-envelope-choices.ts — One company's newest envelopes (id, readable title, status) for the task E-signing stage picker
src/server/esigning/load-envelope-document-names.ts — The document names of some envelopes, in order, to give a code-titled envelope a readable title
src/server/esigning/live-statuses.ts — Statuses in which signers hold live links
src/server/esigning/load-agent-envelope-sources.ts — Checks an agent envelope documents (company, draft, finalised, permission) and returns how each is referenced
src/server/esigning/load-envelope.ts — The live envelope in the active workspace
src/server/esigning/load-send-snapshot.ts — Reads what the send rules and warnings look at, including the expiry, the company name and recipient roles and access code setting
src/server/esigning/load-self-sign.ts — Whether the signed-in person may sign this envelope now, and with what
src/server/esigning/mint-recipient-token.ts — E-signing: mint recipient token
src/server/esigning/optional-text.ts — Trimmed text up to max characters; blank or missing becomes null
src/server/esigning/person-user-id.ts — Writes that change envelopes need a signed-in person
src/server/esigning/prepare-agent-envelope-schema.ts — Input for prepare_envelope: documents and signer contact ids only, never an address
src/server/esigning/prepare-agent-envelope.ts — Starts a draft envelope for an agent, keeping its always-CC copies, never sends it, and returns its send problems and warnings
src/server/esigning/prepare-agent-envelope.test.ts — Tests that an agent gets the print warnings without email addresses
src/server/esigning/drafts-without-signers.ts — Which envelopes are drafts that nobody signs yet
src/server/esigning/letter-agreements.ts — Reads which agreements the letters in an envelope go out for
src/server/esigning/note-letter-agreement.ts — Notes with an envelope which agreement a letter from Generate documents goes out for
src/server/esigning/write-envelope-recipients.ts — Writes the signers and CC of a draft in the caller's transaction
src/server/esigning/put-envelope-document.ts — Writes a document that was read and checked into a draft envelope, with its boxes, in the caller's transaction
src/server/esigning/read-page-count.ts — Page count of a PDF
src/server/esigning/recipient-placement.ts — E-signing: recipient placement
src/server/esigning/remove-envelope-document.ts — Takes a document out of a draft
src/server/esigning/resend-to-recipient.ts — Sends a waiting signer their existing link again, once an hour per signer: a reminder, or the invitation or "your turn" if no email is known to have reached them; never lifts an access-code lock
src/server/esigning/resolve-generated-source.ts — requires a finalised generated document.
src/server/esigning/resolve-vault-source.ts — Reads the PDF of a live vault document, after the vault read permission
src/server/esigning/resolved-source.ts — E-signing: resolved source
src/server/esigning/retire-recipients.ts — Takes every active recipient that is not in keepIds off the envelope
src/server/esigning/save-signer-contact.ts — Saves a new signer to Contacts, or links the contact that has the email, and links every officer record of that person, in one transaction
src/server/esigning/save-signature-placements.ts — Saves the AI's valid proposals as fields in one transaction, with audit and event
src/server/esigning/schemas.ts — E-signing: schemas (an envelope document source may be SHAREPOINT, read by the server, with long IDs; document order); the sign-now request and the list's Company text
src/server/esigning/send-envelope.ts — Sends a draft: records who signs what from the fields, sets the expiry date from its days, links the first signers, mails them and records failed, doubtful or unsent mail
src/server/esigning/send-problems-message.ts — The main line of a refused send, saying a lapsed expiry date outright
src/server/esigning/send-signing-email.ts — Emails one signer the invitation, "your turn" or reminder with their link, and returns what the mail module did
src/server/esigning/set-envelope-delivery.ts — E-signing: set a draft's delivery and reminder days; expiry is a number of days (the date is set on send) or an older fixed date; a person or the prepare_envelope act
src/server/esigning/reminder-day-choices.ts — the day choices for "Remind every" and "Remind before expiry", shared by the wizard, the envelope page and the server
src/server/esigning/reminder-day-choices.test.ts — Tests the reminder day choices and that the schedule schema takes them
src/server/esigning/set-envelope-document-order.ts — saves the order of a draft's documents in one transaction, audited
src/server/esigning/set-envelope-document-visibility.ts — Says who gets the signed copy of one document: everyone on the envelope, or only the signers of that document
src/server/esigning/set-envelope-fields.ts — Replaces every field of a draft, for signers only, and updates who signs which document; a field on a signature line belongs to it (anchorKey)
src/server/esigning/set-envelope-recipients.ts — Replaces the signers and CC of a draft, deleting only fields of signers that are gone and placing a new signer's boxes on their signature blocks; a person or the prepare_envelope act
src/server/esigning/signer-colors.ts — E-signing: signer colors
src/server/esigning/signing-base-url.ts — The base for signing links
src/server/esigning/signing-access.ts — Reads how a signing event was reached (and as which signed-in user) from its metadata
src/server/esigning/signing-access.test.ts — Tests that reader
src/server/esigning/signing-order-map.ts — The wizard's order names mapped to the stored enum
src/server/esigning/source-id-for.test.ts — Tests for source id for
src/server/esigning/source-id-for.ts — The id of the thing an envelope document was made from: the vault document, the generated document, the uploaded file or the SharePoint item
src/server/esigning/suggest-signature-fields.ts — A person's Auto-place signature block: the documents' own signature blocks first; for the others that are signed AI placement when an AI connector is in use, else the standard placement
src/server/esigning/sync-signer-documents.ts — rewrites who signs which document from the fields placed
src/server/esigning/update-envelope-draft.ts — Changes the title, company or message of a draft and says which recipient links it cleared
src/server/esigning/update-signer-contact.ts — saves a signer's name and email to the contact: the company's email, else Main; audited
src/server/esigning/validate-envelope-for-send.ts — Checks a draft against the send rules without changing it, and lists non-blocking warnings, boxes on a page that changed among them (without addresses on request)
src/server/esigning/validate-envelope-for-send.test.ts — Tests that unprintable title, company and role warn without blocking
src/server/esigning/void-envelope.ts — Voids a sent or in-progress envelope and clears saved progress; only signers who had signed keep a link, which says so.
src/server/esigning/write-envelope-event.ts — E-signing: write envelope event

## src/server/esigning/public
src/server/esigning/public/access-code-matches.ts — E-signing: access code matches
src/server/esigning/public/accept-handoff.ts — Checks a hand-off, uses it up and records the opening
src/server/esigning/public/access-code.test.ts — Tests for access code
src/server/esigning/public/access-code.ts — The one-time code's limits, plus its functions under one name (each lives in its own file)
src/server/esigning/public/access-mode-label.ts — How a signer reached the document, as the certificate states it
src/server/esigning/public/access-session-cookie.test.ts — Tests for access session cookie
src/server/esigning/public/access-session-cookie.ts — Proof that this browser entered the right one-time code
src/server/esigning/public/access-session-mac.ts — E-signing: access session mac
src/server/esigning/public/activate-next-signers.ts — Moves every queued signer whose turn has come to NOTIFIED and gives each a fresh link (staff can copy it, and the email goes out when the...
src/server/esigning/public/build-certificate-input.ts — Turns a completed envelope into the certificate content, with the verification page address and firm name; a CC person with no name is "CC"; leaves out mail results and failed file runs; access line and saved-signature note from the signer's events
src/server/esigning/public/build-certificate-pdf.ts — Builds the completion certificate: header band, summary, signer cards, audit trail and document tables, verification; kept blocks, ID and page numbers; a signer may carry a saved-signature note
src/server/esigning/public/build-download-url.ts — Builds a signed, time-limited link to one issued PDF
src/server/esigning/public/certificate-cursor.ts — E-signing: certificate page size (A4), spacing constants and cursor (page, position, and the headings and column titles to restate on a new page)
src/server/esigning/public/certificate-access.ts — The certificate's access line and saved-signature note for one signer
src/server/esigning/public/certificate-access.test.ts — Tests that wording, old events included
src/server/esigning/public/certificate-event-cells.ts — One audit event as its Event, Details and Date cells; no staff address is ever shown
src/server/esigning/public/certificate-event-cells.test.ts — Tests for staff lines on the certificate input
src/server/esigning/public/certificate-layout.test.ts — Tests the certificate layout with 10 signers and 10 documents, extreme values and long names
src/server/esigning/public/certificate-event-label.ts — Plain-English label for each audit event on the certificate; names an opening from Oakportal and a saved-signature signing
src/server/esigning/public/certificate-id.test.ts — Tests for certificate id
src/server/esigning/public/certificate-id.ts — Public certificate id printed on the certificate, for example OAK-7F3K-29QD
src/server/esigning/public/certificate-signer-heading.ts — A signer's line on the certificate, leaving out a role that only repeats the kind, and "CC" said twice
src/server/esigning/public/certificate-signer-heading.test.ts — Tests the certificate's signer line
src/server/esigning/public/certificate-pages.test.ts — Tests paging, page footers, continuation headings, kept blocks, right-to-left values and a role that repeats the kind
src/server/esigning/public/certificate-design.test.ts — Tests the certificate's green, A4 pages, section spacing and closing text
src/server/esigning/public/check-access-session-value.ts — E-signing: check access session value
src/server/esigning/public/check-download-signature.ts — True when the signature matches the artifact and expiry and the expiry has not passed
src/server/esigning/public/check-handoff.ts — Verifies a hand-off query against one recipient
src/server/esigning/public/check-handoff.test.ts — Tests forged, expired and mismatched hand-offs
src/server/esigning/public/check-uploaded-pdf.ts — E-signing: whether an uploaded PDF is a current signed copy, with or without the certificate
src/server/esigning/public/claim-completion-run.ts — claims PENDING, FAILED or stale PROCESSING runs.
src/server/esigning/public/code-request-rate.ts — E-signing: code request rate
src/server/esigning/public/consent-text.ts — The consent the signer agrees to before signing
src/server/esigning/public/consent-text.test.ts — Tests the one-document and several-documents wording
src/server/esigning/public/decline-to-sign.ts — decline under the signing lock, only on an open envelope; needs the access code to have been passed; clears saved progress and records whether the notice to the sender went, and why not.
src/server/esigning/public/direction-mark.ts — The invisible mark that gives a line its text's direction, for certificate and stamped rows.
src/server/esigning/public/decode-signature-png.test.ts — Tests for decode signature png
src/server/esigning/public/decode-signature-png.ts — E-signing: decode signature png
src/server/esigning/public/document-ids-for-copy.ts — Which documents one recipient of the completion mail may be given
src/server/esigning/public/download-link.test.ts — Tests for download link
src/server/esigning/public/download-mac.ts — The signature of a download link: HMAC-SHA256 over the artifact id and the expiry, with a domain prefix so it can never be confused with ...
src/server/esigning/public/draw-page-headers.ts — Certificate ID and "Page x of y" at the foot of every certificate page, and an accent bar on later pages
src/server/esigning/public/draw-audit-table.ts — The certificate's audit trail table with its timeline dots
src/server/esigning/public/draw-certificate-band.ts — The certificate's first-page header band: title, company, firm and certificate ID
src/server/esigning/public/draw-certificate-summary.ts — The certificate's summary strip and envelope line (and the company, when the band cut it)
src/server/esigning/public/draw-document-table.ts — The certificate's document table with page counts and both SHA-256 values
src/server/esigning/public/draw-qr.ts — Draws a QR code on a PDF page; false when the address does not fit
src/server/esigning/public/draw-qr.test.ts — Tests drawing and skipping the QR code
src/server/esigning/public/draw-row.ts — Draws one certificate table row, wrapped per cell, breaking only when taller than a page
src/server/esigning/public/draw-section-icon.ts — The small line icon beside a certificate section heading
src/server/esigning/public/draw-section.ts — Starts a certificate section, keeping its heading with what follows
src/server/esigning/public/draw-signer-card.ts — One person's certificate card: who they are and when they viewed, agreed and signed; says when a saved signature was applied
src/server/esigning/public/draw-signer-card.test.ts — Tests that a certificate card stays whole, its colour and the dash for a missing address
src/server/esigning/public/draw-verification.ts — The certificate's verification block with the check address and QR code
src/server/esigning/public/hex-rgb.ts — A "#RRGGBB" colour as a pdf-lib colour
src/server/esigning/public/row-height.ts — Wraps the cells of one certificate row and measures it
src/server/esigning/public/summarize-user-agent.ts — A browser string in words, for the certificate's Device column
src/server/esigning/public/summarize-user-agent.test.ts — Tests the browser wording
src/server/esigning/public/ensure-room.ts — Starts a new page when the next block would run into the bottom margin, and restates the section, block and column headings there
src/server/esigning/public/file-vault-copies.ts — files the signed copies in the vault (each with the certificate appended, never the certificate on its own), one transaction with a processing record per document
src/server/esigning/public/finish-envelope-completion.test.ts — Tests the verification address and firm name on the certificate, the address the completion mails link to, and that they can be deferred
src/server/esigning/public/finish-envelope-completion-vault.test.ts — Tests that the vault gets each document's combined copy, the plain one when it is missing, and never the certificate alone
src/server/esigning/public/vault-copies-with-certificate.ts — swaps each signed copy for its combined file (with the certificate) for filing, listing any without one
src/server/esigning/public/vault-copies-with-certificate.test.ts — Tests that swap
src/server/esigning/public/finish-envelope-completion.ts — Stamps, issues the certificate (with the verification address) and each copy with the certificate at the end, files the combined copies in the vault (not the certificate alone) under the next version, queues the SharePoint filings in the same transaction, and marks the run done before mailing (now or deferred), tolerating mail errors
src/server/esigning/public/fit-line.ts — Shortens certificate text to one line ending in "…"
src/server/esigning/public/field-problems-error.ts — A refused sign attempt: which fields are wrong and why.
src/server/esigning/public/find-unfit-answers.ts — Typed answers the stamp could not print, or not fit in their boxes, checked at signing with the stamp's own fonts.
src/server/esigning/public/find-unfit-answers.test.ts — Tests which letters are refused at signing: exactly those the stamp would print as "?"
src/server/esigning/public/generate-access-code.ts — A six-digit one-time code, zero-padded
src/server/esigning/public/hash-access-code.ts — Salted with the recipient id, so the six digits cannot be looked up from a hash table
src/server/esigning/public/handoff-mac.ts — The HMAC of a hand-off link
src/server/esigning/public/hash-access-token.ts — Lookup key for a signing link
src/server/esigning/public/is-certificate-id.ts — E-signing: is certificate id
src/server/esigning/public/is-my-turn.test.ts — Tests for is my turn
src/server/esigning/public/is-my-turn.ts — E-signing: is my turn
src/server/esigning/public/load-certificate-view.ts — certificate only for COMPLETED envelopes with an artifact version.
src/server/esigning/public/load-completion-bundle.ts — Everything the completion pipeline needs, final values only, read through the system ctx of the envelope's workspace
src/server/esigning/public/load-other-signatures.ts — What other signers have signed on this signer's documents: pictures, words, ticks and dates, only after the access code and consent.
src/server/esigning/public/printed-field-text.ts — The words the signed PDF prints for one box, also shown to later signers
src/server/esigning/public/others-still-filling.ts — Whether somebody who signs at the same time still has boxes to fill in on this signer's documents
src/server/esigning/public/others-filled-words.ts — Whether somebody who has signed filled in words, a tick or a date on these documents: yes or no only
src/server/esigning/public/load-other-signature-file.ts — The PNG of one of those boxes, or null.
src/server/esigning/public/load-signer-sender-name.ts — Who sent the envelope, as the signing page may name them.
src/server/esigning/public/load-saved-specimen.ts — The saved signature and initials, normalised, with their hashes
src/server/esigning/public/load-signer-next-steps.ts — What a signer's finished page may promise: sender name, copy, link and decline notice.
src/server/esigning/public/load-signing-session.ts — documents filtered to the signer's assignments; stored answers only once the signer has signed (drafts stay out).
src/server/esigning/public/draft-value-where.ts — The marker of a draft value row (its signer has not signed) and the draft file name prefix
src/server/esigning/public/draft-file-where.ts — Which stored files are draft pictures: an exact name, PNG, and used by nothing else
src/server/esigning/public/draft-file-where.test.ts — Tests that every relation of a stored file is covered
src/server/esigning/public/signed-signer-statuses.ts — Envelope states where a signer who has signed can still get a code or be unlocked
src/server/esigning/public/draft-value.ts — What a save stores in a text, date or checkbox box
src/server/esigning/public/save-draft-answers.ts — Saves a signer's answers and pictures as drafts under the signing lock; a stale revision is refused
src/server/esigning/public/saved-picture-flags.ts — Whether the submitted pictures are the saved ones
src/server/esigning/public/saved-picture-flags.test.ts — Tests that comparison and that normalising is stable
src/server/esigning/public/read-draft-picture.ts — Checks a draft signature or initials picture and names it
src/server/esigning/public/load-draft-picture-files.ts — The signer's current draft pictures and their files
src/server/esigning/public/load-draft-answers.ts — A signer's own saved draft, for the signing page to restore
src/server/esigning/public/take-drafts.ts — Deletes draft value rows of a signer or an envelope inside a transaction
src/server/esigning/public/take-signing-lock.ts — The signing lock of one envelope, for signing, saving, declining, voiding and an email correction
src/server/esigning/public/discard-draft-files.ts — Removes draft picture files that no value row uses, after commit
src/server/esigning/public/discard-draft-files.test.ts — Tests that one failed file removal is logged and does not stop the rest
src/server/esigning/public/sweep-draft-files.ts — Removes old orphan draft picture files left by a crash
src/server/esigning/public/load-signer-finish.ts — What a signer who has signed sees: when, how many are left, the phase and the files
src/server/esigning/public/list-signer-files.ts — The finished files one signer may download, named after unseen documents are dropped
src/server/esigning/public/read-signer-file.ts — The bytes of one file the signer is listed for
src/server/esigning/public/build-signer-zip.ts — Every file the signer is listed for, as one zip
src/server/esigning/public/load-field-boxes.ts — Each placed field's box size in PDF points, with rotation and crop applied.
src/server/esigning/public/make-access-session-value.ts — E-signing: make access session value
src/server/esigning/public/mark-completion-failed.ts — Records a failed completion run so the expiry job can retry it
src/server/esigning/public/mask-email.ts — Public pages show a signer's email only in masked form: first letter, then asterisks, then the domain
src/server/esigning/public/new-certificate-id.ts — E-signing: new certificate id
src/server/esigning/public/notify-activated-signers.ts — Emails signers whose turn just came, and records when email is not set up here
src/server/esigning/public/notify-completion.ts — Mails the completion notice to signers, CC, extra copy addresses and the sender with the signed files and certificate attached, or linked when too large, and records each outcome
src/server/esigning/public/notify-sender-of-decline.ts — Tells the person who sent the envelope that a signer declined, with the signer's reason; returns whether the mail left, email is not set up, or there is no active sender
src/server/esigning/public/plan-completion-copies.test.ts — Tests who gets a completion mail, for which recipient and with which documents, the sender included
src/server/esigning/public/plan-auto-sign.ts — Which boxes one press fills and what is left, counting what the saved progress already holds
src/server/esigning/public/plan-auto-sign.test.ts — Tests that plan
src/server/esigning/public/plan-completion-copies.ts — Who gets a completion mail (the sender always), for which recipient, under which names and with which signed documents
src/server/esigning/public/plan-completion-copies.property.test.ts — Property test: one mail per address, the sender included, nobody gets a document they may not see
src/server/esigning/public/max-completion-attempts.ts — How many automatic tries a completion run gets
src/server/esigning/public/plan-field-values.test.ts — Tests for plan field values
src/server/esigning/public/plan-field-values.ts — one write per field, or each wrong field with its reason (required, too long, unticked, or a signature or initials box with no picture or not applied).
src/server/esigning/public/public-ctx-for-certificate.ts — The ctx for the public certificate page: a client-link ctx whose linkId is the envelope id
src/server/esigning/public/public-signing-ctx.ts — The ctx for one signer on a signing link: a client-link ctx whose linkId is the recipient id
src/server/esigning/public/read-signed-download.ts — E-signing: the file behind a signed download link, under the name the envelope page lists it by
src/server/esigning/public/read-source-document.ts — The original PDF bytes of one envelope document; of a vault or generated document the file that was added, by its fingerprint
src/server/esigning/public/record-consent.ts — Records that the signer agreed to the electronic-signature consent, with the time, IP and browser; marks consent given through the staff hand-off
src/server/esigning/public/request-access-code.ts — Mails a fresh one-time code in the e-signing mail frame; refuses new codes while locked; a signer who has signed may ask again while the envelope is open or completed.
src/server/esigning/public/resolve-certificate-by-id.ts — CONTRACTS.md section 2: the public certificate check looks an envelope up by its certificate id with the raw client
src/server/esigning/public/resolve-signing-token.ts — CONTRACTS.md section 2: the one sanctioned raw read for a signing link
src/server/esigning/public/sanitize-pdf-text.ts — pdf-lib's standard fonts only encode WinAnsi characters
src/server/esigning/public/send-due-signing-reminders.ts — Daily job step: the regular or before-expiry reminder each waiting signer is due (the invitation or "your turn" to one never reached); with no limit and email not set up, records one unsent reminder and stops
src/server/esigning/public/due-reminder-kind.test.ts — Tests which reminder is due
src/server/esigning/public/due-reminder-kind.ts — Which mail the daily job owes a signer: the one before expiry, a regular one, or none; each works without the other
src/server/esigning/public/load-reminder-history.ts — Each signer's past automatic reminders, as the reminder rules need them; a moved expiry date gets its own reminder before expiry
src/server/esigning/public/next-scheduled-reminder.test.ts — Tests the next reminder date against the rule the job uses
src/server/esigning/public/next-scheduled-reminder.ts — When the daily job will next mail a signer, worked out from the job's own rule
src/server/esigning/public/sign-under-lock.ts — E-signing: replaces the drafts with the submitted answers and signs, under the envelope lock; keeps that record on the SIGNED event
src/server/esigning/public/sign-now-mode.ts — The two ways a staff signer signs: auto or hand
src/server/esigning/public/signer-ctx.ts — The same client-link ctx with the signer's name as actorName, for audit rows
src/server/esigning/public/signing-link-url.ts — The full signing link for a recipient, rebuilt from the encrypted token
src/server/esigning/public/signing-page-state.test.ts — Tests for signing page state
src/server/esigning/public/signing-page-state.ts — E-signing: signing page state
src/server/esigning/public/stamp-envelope-document.ts — verifies the source sha256 against `originalHash` before stamping.
src/server/esigning/public/stamp-signed-pdf.ts — stamps field values and the certificate ID on every page, using the rotation- and CropBox-aware mapping; text wraps and shrinks to its box, every wrapped row in the answer's direction.
src/server/esigning/public/stamp-signed-pdf.test.ts — Tests that stamped text stays inside its box and page, and that nothing is dropped.
src/server/esigning/public/stamp-certificate-id.ts — Prints the certificate ID at the foot of every page of a signed document
src/server/esigning/public/stamp-certificate-id.test.ts — Tests where the certificate ID sits on signed pages
src/server/esigning/public/store-issued-artifact.ts — E-signing: store an issued artifact (signed copy, certificate, or signed copy with the certificate)
src/server/esigning/public/append-certificate-pages.ts — Appends the certificate's pages to the end of a signed PDF
src/server/esigning/public/append-certificate-pages.test.ts — Tests the appended pages, sizes and rotation
src/server/esigning/public/apply-saved-signature.ts — Puts the saved pictures in this signer's boxes (keeping initials they already drew when none are saved): signs, or saves a draft when boxes are left
src/server/esigning/public/make-documents-with-certificate.ts — Makes and stores each signed copy with the certificate, one at a time, never failing the completion
src/server/esigning/public/make-documents-with-certificate.test.ts — Tests making the copies with the certificate and their failures
src/server/esigning/public/make-portal-session-value.ts — The value of the hand-off cookie
src/server/esigning/public/completion-files.ts — Which files one completion mail carries, named as the envelope page names them
src/server/esigning/public/completion-files.test.ts — Tests the files a completion mail carries
src/server/esigning/public/submit-signature.ts — checks the answers and their fit, stores the normalised PNGs, signs and removes the draft pictures; completion mails go after the response; for a hand-off session records how the signer got in and whether saved pictures were used
src/server/esigning/public/verify-access-code.ts — atomic attempt counting before comparing the code.
src/server/esigning/public/wrap-line.ts — Wraps one certificate line to a width (the page width by default) and returns its rows
src/server/esigning/public/wrap-line.test.ts — Tests that a wrapped right-to-left value keeps its direction on each row, and that continuation rows are not indented
src/server/esigning/public/write-signing-event.ts — E-signing: write signing event
src/server/esigning/public/build-clean-png.ts — rebuilds a PNG from IHDR, IDAT and IEND only.
src/server/esigning/public/check-png-header.ts — enforces the 8-bit RGBA, non-interlaced, 2000×1000 header rule.
src/server/esigning/public/check-portal-session-value.ts — Verifies the hand-off cookie
src/server/esigning/public/encode-rgba-png.ts — writes an 8-bit RGBA PNG from raw pixels.
src/server/esigning/public/load-signer-document-file.ts — returns a signer's original PDF when the access rules and hash check pass.
src/server/esigning/public/normalise-signature-png.test.ts — unit tests for the signature PNG rules.
src/server/esigning/public/normalise-signature-png.ts — validates and re-encodes a drawn signature PNG.
src/server/esigning/public/png-chunk.ts — PNG chunk type, signature bytes and chunk serialiser.
src/server/esigning/public/png-refusal.ts — the single signature-image ValidationError.
src/server/esigning/public/portal-session-value.test.ts — Tests the hand-off cookie value
src/server/esigning/public/read-png-chunks.ts — splits a PNG into chunks, checking lengths and CRCs.
src/server/esigning/public/reencode-png.ts — decodes a PNG with UPNG and re-encodes it as RGBA.
src/server/esigning/public/reject-animation-chunks.ts — refuses acTL, fcTL and fdAT chunks.
src/server/esigning/public/upng.ts — loads the @pdf-lib/upng codec from its CJS default export.

## src/server/generation
src/server/generation/add-task-blockers.ts — Blocks deleting a document that is the result of a live task stage, naming the task
src/server/generation/assert-no-missing-placeholders.ts — refuses to finalise while the batch item still lists missing placeholders
src/server/generation/assert-no-dead-refs.ts — refuses to finalise while the text shows a reference to a section the document does not have
src/server/generation/build-generated-zip.ts — One zip of the PDFs of several generated documents, listing any left out
src/server/generation/bulk-skip-reason.test.ts — Tests why each bulk action skips each status
src/server/generation/bulk-skip-reason.ts — Why a bulk action leaves a document alone, by status
src/server/generation/check-agent-answers.test.ts — Tests for check-agent-answers
src/server/generation/check-agent-answers.ts — Refuses agent answers that are unknown keys, ID-number keys or carry an ID number or secret
src/server/generation/check-signing-selection.test.ts — Tests which ticked documents can start one envelope
src/server/generation/check-signing-selection.ts — Ticked documents must all be finalised and of one company to be sent together
src/server/generation/delete-generated-document.ts — Moves a generated document to the recycle bin unless something uses it; audited with the reason
src/server/generation/edited-word-content-json.test.ts — Tests the content record of an edited Word document
src/server/generation/edited-word-content-json.ts — Content record of a Word document after an in-app edit: no engine mark, stays a Word document
src/server/generation/ensure-generated-pdf.ts — stores a PDF for a finalised generated document before it joins an envelope, so its fingerprint stays
src/server/generation/generate-agent-document.ts — Makes and renders one draft from a template for one company as an agent; never finalises or sends
src/server/generation/is-person-only-answer-key.ts — True for an answer key that names an ID number, bare or dotted
src/server/generation/is-word-document.test.ts — Tests telling Word documents from text documents
src/server/generation/is-word-document.ts — True for a Word-template or imported Word document
src/server/generation/load-delete-blockers.ts — Why a generated document cannot be deleted (envelope, agreement, task) and where to deal with it
src/server/generation/lock-finalised-document.ts — guarded DRAFT to FINALIZED update plus audit entry in one transaction (it says when a SharePoint filing was queued), and inserts the SharePoint filing row in the same transaction (a failure there undoes the finalise); also brings draft envelopes that hold the document up to date
src/server/generation/make-stored-pdf.ts — the file to keep for a generated document: a copy of its filed PDF, or a fresh print, with the places of its signature lines
src/server/generation/read-editor-docx.ts — A Word draft's Word file, for the in-app editor
src/server/generation/run-bulk-generated-documents.ts — Runs finalise, archive, unarchive or delete over several documents, one outcome each
src/server/generation/save-word-document-content.ts — Saves a Word document edited in the app, makes its PDF again, updates the unfilled fields, audited
src/server/generation/rescan-word-missing.ts — The fields still unfilled in an edited Word file, out of those the generation record lists
src/server/generation/skipped-header.test.ts — Tests the capped list of documents left out of a zip
src/server/generation/skipped-header.ts — The documents left out of a zip as a response header value, cut to fit
src/server/generation/start-envelope-from-generated.ts — Draft envelope from ticked finalised documents of one company; nothing is sent
src/server/generation/zip-skip-text.ts — Why a document is left out of the zip, by code
src/server/generation/read-own-values.ts — The shared values a person typed for one document only (configuration.ownValues): they stand in for the batch's. Empty for an item with none, and for damaged data
src/server/generation/assert-can-finalise.ts — Everything a document needs before it is finalised; gives its PDF. Of several that go together all are asked first, so that none is finalised when another cannot be
src/server/generation/assert-needs-confirmed.ts — Refuses to finalise a document with something open until the person said to go on, naming it
src/server/generation/load-open-points.ts — What is still open in stored documents
src/server/generation/what-stops-finalising.ts — The one list of what keeps a made document from being finalised whatever is filled in, each in words once
src/server/generation/text-stops.ts — What the text of a made document says that nobody may send: a missing section, a scope of work that did not print
src/server/generation/open-points-of.ts — What is still open in one stored document, live or not
src/server/generation/not-complete-error.ts — The error of a document that is not complete, with what is open
src/server/generation/make-draft-once.ts — Makes one draft of a batch for its page; asked again because the answer was lost, it says what was made then

## src/server/requests
src/server/requests/create-and-send-document-request.ts — creates and sends a request, discarding the draft on send failure
src/server/requests/discard-draft-request.ts — deletes an unsent draft request

## src/server/requests/public
src/server/requests/public/check-upload-ip-limit.ts — per-IP upload rate rule; records the post and returns whether it is within the limit
src/server/requests/public/read-limited-form.test.ts — tests for the above
src/server/requests/public/read-limited-form.ts — Reads a multipart body as FormData, but gives up (null) once more than maxBytes have arrived, whatever the Content-Length header claimed
src/server/requests/resend-failed-recipients.ts — "send again" only to recipients who were never emailed

## Forms and intake (added with the forms and intake build)
src/server/forms/add-form-field.ts — Adds a question at the end of the form, or directly below another; a dropdown can be fed by a system list, which is linked, not copied
src/server/forms/add-repeat-section.ts — Adds a repeating section at the end of a form: start marker, one sample question and end marker, with an audit entry
src/server/forms/ai-review-status-text.test.ts — Tests: aiReviewStatusText
src/server/forms/ai-review-status-text.ts — The plain-words status of a response's AI review, shown on its page and in its list
src/server/forms/answer-choices-for.ts — The choices a response is read against, taken from the form's questions (own and by key)
src/server/forms/answer-choices.ts — Types for the choices a response is read against
src/server/forms/answer-length-limit.test.ts — Tests for answerLengthLimit
src/server/forms/answer-length-limit.ts — Most characters a typed answer may have: the question's own longest length (1 to 5,000) when it stores one, else 500, 20,000 or 200
src/server/forms/answer-required-message.ts — The line shown when a required question has no answer
src/server/forms/answer-row-text.test.ts — Tests: answerRowText
src/server/forms/answer-typed-text.ts — The typed text of an answer
src/server/forms/answer-types.ts — The shape of one field as the answer validator sees it, and of a validated answer (a section's answer is a list with a slot per entry)
src/server/forms/answerable-types.ts — Field types that only display content
src/server/forms/archive-form.ts — Archives the form: it stops taking answers and leaves the active list
src/server/forms/assert-can-submit-form.ts — Checks that the caller may submit this form: a client link for it, or staff with the right permission
src/server/forms/assert-field-removable.test.ts — Test: simple and nested rules block removal, naming the questions
src/server/forms/assert-field-removable.ts — Refuses removing a question that another question's show or hide rule reads
src/server/forms/build-form-public-url.ts — The public address of a form
src/server/forms/build-id-number-value.test.ts — Tests for the stored ID number value
src/server/forms/build-id-number-value.ts — What an ID number answer holds in storage: the mask for display and the encrypted value
src/server/forms/build-proposal-flags.ts — Intake flags for a response, stored in Proposal.changes as { flags: string[] } (the intake inbox reads plain strings)
src/server/forms/build-submission-flags.ts — Intake flags for one response: an ID number another contact already holds, and a company mapping with no company yet
src/server/forms/completion-percent.test.ts — test for completion-percent
src/server/forms/completion-percent.ts — finished responses as a percentage of finished plus open drafts
src/server/forms/count-new-responses.ts — One database count of form responses waiting for review (not reviewed, and flagged or not sent to intake), for the Forms tab badge
src/server/forms/count-new-responses-by-form.ts — The same responses counted form by form, for the "N new" pill on the Forms list
src/server/forms/draft-expiry.test.ts — Tests: draftExpiresAt
src/server/forms/draft-lifetime-days.test.ts — Tests: draftLifetimeDays
src/server/forms/draft-lifetime-days.ts — How many days a saved draft lasts
src/server/forms/export/build-xlsx.test.ts — Tests for build-xlsx
src/server/forms/export/build-xlsx.ts — A .xlsx file (an Office Open XML zip) with the given sheets, written by hand so no spreadsheet package is needed
src/server/forms/export/draft-export-row.ts — One row of the Drafts sheet: saved time, respondent, email, attachment count and names, the question cells, then the locale the
src/server/forms/export/export-columns.ts — The question columns of an export: today's questions in form order, beside each one a column per other wording it was answered under, then the questions no longer on the form; labels unique ("(2)", "(3)")
src/server/forms/export/export-details-rows.ts — The rows of the Export details sheet: who exported, when, the scope and the filters used
src/server/forms/export/export-field-templates.ts — The file-name templates of a form's upload questions, by question key
src/server/forms/export/export-file-name.test.ts — Tests for export-file-name
src/server/forms/export/export-file-name.ts — The download name of an export: <form slug>-responses-<yyyy-mm-dd>.xlsx, with the date in Singapore time
src/server/forms/export/export-responses.ts — Builds the staff export: a Responses sheet, a Drafts sheet when asked, and an Export details sheet
src/server/forms/export/export-row-limit.ts — The most responses one export holds
src/server/forms/export/export-types.ts — What an export asks for: the scope, the list's filter words, the selected ids (for "selected"), and whether drafts go in
src/server/forms/export/load-export-drafts.ts — The saved drafts an export's Drafts sheet holds, last saved first, within the filter's date range
src/server/forms/export/load-export-rows.ts — The responses (and, when asked, the saved drafts) an export covers, answers masked and file names worked out
src/server/forms/export/masked-answer-record.ts — Stored answers as a plain record with every ID number masked, as the screen shows them
src/server/forms/export/name-owner-files.ts — The download names of one owner's files (a response or a saved draft), by upload id, from the form's file-name templates
src/server/forms/export/response-export-row.ts — One row of the Responses sheet: reference, status, submitted time, respondent, email, tags, attachment count and names, then one cell per
src/server/forms/export/upload-name-map.ts — The download name of each file, keyed by both its upload id and its file id, so an answer holding either id reads as the name
src/server/forms/export/xlsx-cell-xml.ts — One cell as an inline string, so text that starts with "=" stays text
src/server/forms/export/xlsx-clean-text.ts — Characters a spreadsheet cell cannot hold: control characters other than tab, line feed and carriage return, the two non-characters, and lone
src/server/forms/export/xlsx-column-letter.test.ts — Tests for xlsx-column-letter
src/server/forms/export/xlsx-column-letter.ts — The spreadsheet column letters for a 0-based column index: 0 is A, 25 is Z, 26 is AA, 51 is AZ, 52 is BA
src/server/forms/export/xlsx-parts.ts — Fixed parts of the workbook package
src/server/forms/export/xlsx-sheet-name.ts — A worksheet name Excel accepts: no [ ] : * ? / \, at most 31 characters, "Sheet" when nothing is left, and unique without regard to case
src/server/forms/export/xlsx-sheet-xml.ts — One worksheet part: the header row frozen (ySplit 1), columns sized from their widths or their longest text (12 to 60 characters), body cells
src/server/forms/export/xlsx-types.ts — One worksheet of an export
src/server/forms/extend-day-end.test.ts — Tests: extendDayEnd
src/server/forms/extend-day-end.ts — The last moment of a Singapore calendar day (UTC+8), as an instant
src/server/forms/format-form-option-problems.test.ts — Test: lines in form order, unlabelled questions named
src/server/forms/format-form-option-problems.ts — One plain line per question that has a choice problem or a rule on a nested choice
src/server/forms/field-answer-context.ts — The optional context of an answer check: other answers, fields, today and whether the save is half-finished
src/server/forms/later-of.test.ts — Tests: laterOf
src/server/forms/later-of.ts — The later of two dates
src/server/forms/list-draft-uploads.ts — The files a saved draft holds, oldest first, with the name and size from storage
src/server/forms/encode-answers.test.ts — Tests for encodeAnswers
src/server/forms/field-rules/list-rule-conflicts.test.ts — Tests for listRuleConflicts
src/server/forms/field-rules/list-rule-conflicts.ts — The plain problem with each rule that cannot work as given (minimum above maximum, offset with no date question, ...)
src/server/forms/field-rules/plan-rules-save.test.ts — Tests for planRulesSave
src/server/forms/field-rules/plan-rules-save.ts — What a question save writes for the Rules tab: the answer type and the merged rules, refusing conflicts the save brings
src/server/forms/field-rules/rules-patch-schema.test.ts — Tests for rulesPatchSchema
src/server/forms/field-rules/rules-patch-schema.ts — The rule values a builder save may send, with Oakcloud's limits
src/server/forms/is-answer-required.test.ts — Tests for isAnswerRequired
src/server/forms/lock-submission-meta.test.ts — Tests for lockSubmissionMeta
src/server/forms/lock-submission-meta.ts — Changes a response's metadata under a row lock, setting the returned keys and keeping every other key
src/server/forms/is-page-boundary.test.ts — Tests for isPageBoundary
src/server/forms/list-field-option-problems.test.ts — Test: each problem code on its own and together
src/server/forms/list-field-option-problems.ts — Lists a choice question's problems: duplicate value, minimum above the options, required on a single choice, Other box on a mapped question or a dropdown
src/server/forms/new-responses-from.ts — The shared SQL (FROM and WHERE) of the responses waiting for review
src/server/forms/collect-mapped-answers.ts — Clear text of the mapped answers that are not ID numbers, used to name the respondent
src/server/forms/collect-upload-file-ids.ts — Every stored file id named in the answers to file questions (text ids only)
src/server/forms/create-contact-form-link.ts — A personal link for one contact to fill in a form
src/server/forms/create-form.ts — Creates an unpublished form with a fresh public id
src/server/forms/delete-draft.ts — Deletes a saved draft, its link and its files (the draft goes first, then the stored bytes; a stuck file is left for the nightly cleanup), with the reason in the audit history
src/server/forms/derive-response-status.test.ts — Tests for the response status word
src/server/forms/derive-response-status.ts — The status word shown on a response
src/server/forms/draft-expiry.ts — Saved drafts and their resume links keep answers for 30 days from the last save, or the form's own number of days
src/server/forms/draft-progress.test.ts — Tests for draft progress
src/server/forms/draft-progress.ts — Share of the answerable questions that have an answer, as a whole percentage (0 to 100)
src/server/forms/encode-answers.ts — The answers as stored on the submission: ID numbers as a mask (encrypted, one slot at a time inside a repeating section), a time as { time, timezone }
src/server/forms/ensure-unique-field-key.ts — The first answer key not used in this form: base, then base_2, base_3 and so on
src/server/forms/ensure-unique-form-slug.ts — The first free slug for a form in the workspace: base, then base-2, base-3 and so on
src/server/forms/extend-draft.ts — gives a saved draft a later last day (chosen, within a year) with a reason in the audit history
src/server/forms/find-duplicate-contact-id.ts — True when another live contact in the workspace already holds this ID number (compared by its keyed hash)
src/server/forms/find-respondent-email.ts — The respondent's email: the first short text question whose label asks for an email
src/server/forms/generate-form-token.ts — A personal or resume token for a form link: 32 random bytes, URL-safe
src/server/forms/generate-public-id.ts — The public id in the link /f/<publicId>: 9 random bytes, URL-safe, 12 characters
src/server/forms/get-contact-form-link-url.ts — The personal link of a contact, rebuilt from its encrypted token for the Copy button
src/server/forms/get-draft-resume-url.ts — The resume link of a draft, rebuilt from its encrypted token so staff can copy it again
src/server/forms/get-draft.ts — One saved draft with the form's questions and how far it got
src/server/forms/get-form.ts — One form with its questions in position order
src/server/forms/get-submission.ts — One response with its questions as it was asked them, those no longer on the form apart, and what is known of later edits; the ID number hash is left out
src/server/forms/has-answer.ts — True when the answer holds something: text with a visible character, or a list with something in it (a list of blank entries has nothing)
src/server/forms/hash-form-token.ts — Only a SHA-256 hash of a form token is used for lookups
src/server/forms/is-blank-answer.ts — True for an answer with nothing in it: missing, null, blank text or an empty list
src/server/forms/is-id-number-field.test.ts — Tests for ID number question detection
src/server/forms/is-id-number-field.ts — Tells whether a short text question asks for an ID number, from its label or key
src/server/forms/id-words.ts — The words in a label or key that mark an ID number.
src/server/forms/without-id-row-values.ts — An answer with the ID numbers left out of its list rows.
src/server/forms/carry-draft-expiry.ts — A carry draft is kept for a week
src/server/forms/list-drafts.ts — Saved drafts that have not expired (not carry drafts), most recently saved first, with how far each person has got
src/server/forms/list-drafts.test.ts — Tests that the saved drafts order ends on the id
src/server/forms/id-number-messages.ts — The reasons an ID number is refused and their plain-words messages
src/server/forms/id-reason-of-error.ts — The reason code of an ID number's refusal message
src/server/forms/public/cleared-id-message.ts — The words for why a draft's refused ID number was refused
src/server/forms/public/cleared-id-message.test.ts — Tests that only the fixed ID refusal messages come out of a draft
src/server/forms/list-form-completion.ts — completion percentage per form (saved drafts only)
src/server/forms/list-forms.ts — The workspace's forms in the order asked (last changed, newest, or name), each with its question count
src/server/forms/list-option-presets.ts — The workspace's option lists with usage, protection and what each may do; SSIC counts the live codes, or its stored choices when there are none
src/server/forms/notify/build-staff-notice-mail.ts — The staff notice: the form, the reference, when it came in, who sent it, a link, and what is attached
src/server/forms/notify/discard-temporary-notice-pdf.ts — Removes the temporary PDF of a staff notice
src/server/forms/notify/notice-limits.ts — The limits on the files a staff notice carries, as Oakcloud sets them: at most 20 files (the PDF counts), and 20 MB in all
src/server/forms/notify/notify-company-permission.test.ts — Tests that the staff notice job may read the company its PDF names
src/server/forms/notify/notify-staff-of-response.ts — Emails the form's staff about a new response, after the submit has committed
src/server/forms/notify/pick-notice-attachments.ts — Chooses the files a staff notice carries: the PDF first, then the uploads in order
src/server/forms/notify/plan-staff-notice.test.ts — Tests for plan-staff-notice
src/server/forms/notify/plan-staff-notice.ts — Whether a staff notice goes out for a form, to whom, and with what attachments
src/server/forms/notify/store-notice-pdf.ts — Stores the response PDF for one staff notice
src/server/forms/pdf/apply-file-name-template.ts — Fills a file name template: each [key] (letters, digits and underscores, any case) becomes its value, looked up in lower case; an unknown key
src/server/forms/pdf/build-pdf-items.empty.test.ts — Tests that the PDF prints no empty section or heading
src/server/forms/pdf/build-pdf-items.test.ts — Tests for build-pdf-items
src/server/forms/pdf/build-pdf-items.ts — The items of a response PDF, in form order: a repeating section from buildRepeatEntries (section-fed names, signature pictures, widths), other answers through answerCellText
src/server/forms/pdf/file-extension.ts — The extension a downloaded file gets: the one on its stored name, in lower case (IMG_1.JPG gives ".jpg"), else the one its file type
src/server/forms/pdf/headings-with-nothing-under.test.ts — Tests finding headings with nothing printed under them
src/server/forms/pdf/headings-with-nothing-under.ts — finds PDF headings with nothing printed under them
src/server/forms/pdf/load-response-pdf-data.ts — Loads what one response's PDF is drawn from: the form, the answers, the logo, the footer and the file name
src/server/forms/pdf/name-submission-files.ts — The download name of each file of one response, by upload id: the question's file-name template filled in, or the stored name
src/server/forms/pdf/pdf-col-span.ts — The number of columns (of 12) a question of this width spans in the PDF grid
src/server/forms/pdf/pdf-logo-data-uri.ts — The workspace logo as a data URI for the PDF header
src/server/forms/pdf/pdf-style.ts — The stylesheet of the response PDF: a 12-column grid, labels above value boxes, signature boxes, info blocks, FAQ and repeat cards
src/server/forms/pdf/pdf-types.ts — The plain data the response PDF is drawn from
src/server/forms/pdf/render-pdf-field.ts — One question: its label, then the value in a box
src/server/forms/pdf/render-pdf-info-block.ts — An info block: a heading, a text block, or a FAQ
src/server/forms/pdf/render-pdf-repeat.ts — A repeating section: its title and hint, then one card per entry with the entry's questions laid out by width
src/server/forms/pdf/response-name-variables.test.ts — Tests for response-name-variables
src/server/forms/pdf/response-name-variables.ts — The placeholders a response file-name template can use: the form and response, the submit time in Singapore (as Oakcloud's stamps), and
src/server/forms/pdf/response-pdf-file-name.ts — The download name of a response's PDF
src/server/forms/pdf/safe-file-name.test.ts — Tests for safe-file-name
src/server/forms/pdf/safe-file-name.ts — A file name that is safe on every system: no < > " / \ | ? * or control characters, spaces collapsed, dots and spaces trimmed at the ends,
src/server/forms/pdf/file-name-unsafe.ts — The characters no file name keeps
src/server/forms/pdf/mask-split-id-text.ts — Masks ID numbers in a file name, also ones split by characters the name drops or by spaces, or joined to other text
src/server/forms/pdf/mask-split-id-text.test.ts — Property tests that no file name of a form shows a full ID number, and that ordinary names stay as they are
src/server/forms/pdf/reads-as-id-number.ts — Whether a letter, seven digits and a letter in a file name are an ID number or only ordinary words around a number
src/server/forms/pdf/strip-trailing-extension.ts — A name without the extension it already ends in (compared without regard to case), so a template that spells the extension out does not
src/server/forms/pdf/upload-download-names.test.ts — Tests for upload-download-names
src/server/forms/pdf/upload-download-names.ts — The download name of each file of one response (or draft), by upload id
src/server/forms/public/answerable-section-members.ts — The questions of a section that take an answer in each entry (not display rows, uploads, signatures or name checks)
src/server/forms/public/receipt/build-copy-mail.test.ts — Tests for build-copy-mail
src/server/forms/public/receipt/build-copy-mail.ts — The email a respondent gets when they ask for a copy of their answers: a short line, the reference, and a link that works for 7 days
src/server/forms/public/receipt/check-receipt-rate.ts — The limits on the two things a stranger can ask for: a PDF (20 per address and 10 per response per hour) and a copy email (3 per response and
src/server/forms/public/receipt/check-receipt-token.ts — Reads a receipt token for this form and these allowed scopes
src/server/forms/public/receipt/handle-email-copy-post.ts — "Email me a copy": the respondent's own stored email gets a link (7 days) to the answers
src/server/forms/public/receipt/load-receipt-view.ts — The confirmation page's receipt for a token from the address bar, or null when there is no valid token or the response is gone
src/server/forms/public/receipt/make-receipt-token.ts — A token for one response of one form, in one scope: <scope>.<submissionId>.<expiresAtSec>.<mac>
src/server/forms/public/receipt/plausible-receipt-token.ts — A receipt token that has the right shape, or null
src/server/forms/public/receipt/receipt-scope.ts — What a receipt token may be used for: "page" for the confirmation page's download and copy (30 minutes), "mail" for the link in the copy
src/server/forms/public/receipt/receipt-text.test.ts — Tests for receipt-text
src/server/forms/public/receipt/receipt-text.ts — The words on the confirmation page: the form's own title and message (settings.completion) or the plain defaults
src/server/forms/public/receipt/receipt-view.ts — What the confirmation page shows of a receipt: the reference, the download link and the email button (each only when its actions are on),
src/server/forms/responses/answer-cell-text.ts — One answer as the text of a list or export cell; a dropdown fed from a repeating section shows the person's name (give it the answers), a signature reads Signed
src/server/forms/responses/answer-cell-text.test.ts — Tests: a section-fed dropdown cell shows names, a signature reads Signed, lists of rows read as lines
src/server/forms/responses/answer-columns.ts — One column per answerable question, in the order of the form's responseTable settings
src/server/forms/responses/assert-can-link-response.ts — only a signed-in person may link
src/server/forms/responses/company-answer-key.ts — The key of the question mapped to "Company name", the one rule givenCompanyName also uses
src/server/forms/responses/contact-search-sql.ts — contactSearchSql(pattern): the contact a response shows has a matching name or email
src/server/forms/responses/date-range-bounds.test.ts — Tests for date-range-bounds
src/server/forms/responses/date-range-bounds.ts — The instants bounding a Singapore day range (UTC+8, no daylight saving): gte is the start of the first day, lt the start of the day after
src/server/forms/responses/delete-response-attachment.ts — Deletes one file from a live response: its bytes first, then, in one transaction, the answer that named it, the upload and the stored file,
src/server/forms/responses/delete-response.ts — Deletes one response (soft: deletedAt is set), with its uploaded files and the stored files behind them
src/server/forms/responses/delete-responses.ts — Deletes several responses, one at a time (each with its own transaction and audit entry)
src/server/forms/responses/find-matching-ids.ts — The ids of the responses a where-piece matches, newest first, and the total
src/server/forms/responses/link-pending-intake.ts — links the pending intake item when allowed
src/server/forms/responses/link-response-record.test.ts — Tests who may link a response and what is written and audited
src/server/forms/responses/link-response-record.ts — links or unlinks a response, with audit
src/server/forms/responses/link-response-schema.test.ts — Tests the input rules for linking
src/server/forms/responses/link-response-schema.ts — input rules for linking
src/server/forms/responses/list-response-history.ts — The audit entries of one response, newest first (at most 50, and whether older ones were left out), for its History card
src/server/forms/responses/load-attachment-rows.ts — The files of many responses, grouped by response id, with no bytes: two queries (the uploads, then their stored files)
src/server/forms/responses/load-link-targets.ts — refuses deleted or other-workspace records
src/server/forms/responses/load-link-views.ts — linked names, hidden without read permission
src/server/forms/responses/load-response-files.ts — The uploads of one response with the storage fields of each stored file (the bytes are not read here)
src/server/forms/responses/load-response-links.ts — loads what each response shows, for the current request
src/server/forms/responses/lock-response-link.test.ts — Tests that only a live response of the workspace is locked
src/server/forms/responses/lock-response-link.ts — reads a response's links under a row lock
src/server/forms/responses/normalize-response-tags.ts — Tags as Oakcloud keeps them: trimmed, runs of spaces collapsed, cut at 48 characters, no empty or case-insensitive duplicates (the first
src/server/forms/responses/order-column-keys.ts — The column keys in the order the form's table settings name them
src/server/forms/responses/parse-response-filter.ts — The list's query words (status, q, tag, notTag, from, to, page, size) read into a filter
src/server/forms/responses/read-removed-links.ts — the records a person removed from a response
src/server/forms/responses/read-response-tags.ts — The tags stored on a response (metadata.responseTags, Oakcloud's key), normalised for reading
src/server/forms/responses/read-review-state.test.ts — Tests for reading the review state from stored words
src/server/forms/responses/read-review-state.ts — Reads a response's review state from Oakcloud's stored words (responseReviewStatus, else reviewedAt)
src/server/forms/responses/remove-file-bytes.ts — Removes one stored file's bytes from the provider that holds them
src/server/forms/responses/remove-upload-from-answers.ts — A copy of the answers with each id removed: a string answer equal to an id becomes "", an id inside a list is dropped, and repeat-group
src/server/forms/responses/resolve-response-links.ts — the rule for which company and contact each response shows
src/server/forms/responses/response-filter.ts — The words a response list can be filtered by
src/server/forms/responses/response-link-reads.test.ts — Tests which company and contact a response shows in the page and list
src/server/forms/responses/response-link-summary.test.ts — Tests the audit wording, which names no record
src/server/forms/responses/response-link-summary.ts — audit wording for a link change
src/server/forms/responses/response-reference.ts — The reference a person quotes for a response: the last 8 characters of its id, in upper case (the whole id when it is shorter)
src/server/forms/responses/response-schemas.ts — The filter words of the responses list, shared by the list, the export and the bulk actions
src/server/forms/responses/response-where-sql.ts — The FROM and WHERE of a response list, export or bulk action, as one SQL piece: this workspace, this form, live responses only, then the
src/server/forms/responses/review-status-sql.ts — The review state of a response as one SQL CASE over s."metadata" (the FormSubmission alias)
src/server/forms/responses/review-status.ts — The review states a staff person sets on a response
src/server/forms/responses/search-filter-sql-link.test.ts — Tests the company search's link order in SQL
src/server/forms/responses/search-filter-sql.ts — The search box: a respondent's name or email, the linked company's name, the linked contact's name or email, the company name typed on the form, a tag, or the reference
src/server/forms/responses/search-link-contacts.test.ts — Tests the contact search for linking
src/server/forms/responses/search-link-contacts.ts — contact search by name or email
src/server/forms/responses/set-response-review-status.ts — Sets a response's review state, or undoes it with New
src/server/forms/responses/set-response-tags.ts — Replaces a response's tags (metadata.responseTags, deleted when empty)
src/server/forms/responses/status-filter-sql.ts — The status chip as SQL (null for All)
src/server/forms/responses/tag-filter-sql.ts — One condition per tag: an include tag must be on the response, an exclude tag must not be
src/server/forms/responses/to-submission-row.ts — One raw response as a list row: reference, masked answers, review state, tags, attachments and the derived status
src/server/forms/saved-drafts-only.ts — Filter that leaves a carry draft (Continue or Back on a paged form) out of what staff see
src/server/forms/list-recent-submissions.ts — most recent responses across forms
src/server/forms/list-submission-uploads.ts — The files a response holds, with the name and size from storage
src/server/forms/list-submissions.ts — Responses to one form, filtered, searched and paged in SQL, with answer columns, tags, attachments and status
src/server/forms/load-company-current-values.ts — What the company holds now for the mapped company fields
src/server/forms/load-company-names.ts — Company names for the ids given, keyed by id
src/server/forms/load-contact-current-values.ts — What the contact holds now for the mapped contact fields
src/server/forms/load-current-values.ts — The current record values for the mapped targets
src/server/forms/load-draft-for-submit.ts — The saved draft a submission finishes
src/server/forms/load-field-or-throw.ts — A field of this form, or NotFound
src/server/forms/load-form-or-throw.ts — A live (not deleted) form in the workspace, or NotFound
src/server/forms/load-intake-proposal-refs.ts — The submission ids that already have an intake proposal
src/server/forms/load-open-contact-link.ts — A personal link that has not been used yet and is still in date
src/server/forms/load-published-form.ts — A form that people can answer: published, not deleted, with its fields in position order
src/server/forms/mapping-target-label.ts — Human label for a mapping target, shown in the builder and in intake rows
src/server/forms/mapping-targets.ts — The record fields a form answer can be mapped onto, each one an intake applier can write
src/server/forms/move-item.test.ts — Tests for moving a question up or down
src/server/forms/move-item.ts — Returns a copy of the list with one item moved one place up or down
src/server/forms/option-problem-text.test.ts — Test: one sentence per problem, none with code words
src/server/forms/option-problem-text.ts — The plain sentence for each choice problem
src/server/forms/parse-field-condition.ts — Reads the condition column: { fieldKey, equals } or null
src/server/forms/pick-respondent.ts — The name of the respondent from the answers mapped to a name (or the company), and the email found from the questions
src/server/forms/public/answer-clip-limit.test.ts — Tests: answerClipLimit
src/server/forms/public/answer-clip-limit.ts — The most characters read from one posted answer before validation (one over the limit, so too long is refused, never cut): typed text by its own limit, a choice or nested pick up to 5,001, an Other box 5,000, a signature picture its image cap
src/server/forms/public/answer-input-name.ts — Input name for an answer
src/server/forms/public/answers-from-form-data.test.ts — Tests for reading answers from a posted form
src/server/forms/public/answers-from-form-data.ts — Reads answers for the form's own questions through readPostedValue, up to one over each limit (never cut), adding the always-ticked choices; a repeating section is read entry by entry
src/server/forms/public/apply-dynamic-options.test.ts — Tests for apply-dynamic-options: browser side.
src/server/forms/public/apply-dynamic-options.ts — Browser side: rebuilds the choices of a section-sourced dropdown from the names typed in the entries
src/server/forms/public/apply-entries-change.test.ts — Tests for apply-entries-change: adds or removes one entry across every question of a section.
src/server/forms/public/apply-entries-change.ts — Adds or removes one entry across every question of a section (new entries start with preselected choices, prefilled read-only answers stay), keeping the limits and never changing the input
src/server/forms/public/apply-entry-rules.test.ts — Tests for apply-entry-rules: browser side.
src/server/forms/public/apply-entry-rules.ts — Browser side: shows or hides the questions inside each entry of each section with the rules the server applies, and returns those no entry shows
src/server/forms/public/column-members.test.ts — Tests for column-members: a read-only question and a display row are left out.
src/server/forms/public/column-members.ts — The questions of a section an add or a remove rewrites: answerable ones, not read-only (prefilled) ones.
src/server/forms/public/default-answer-of.test.ts — Tests for default-answer-of: single and multiple choice defaults, and none for read-only or text questions.
src/server/forms/public/default-answer-of.ts — The preselected choice or choices of a question, or null when nothing is preselected.
src/server/forms/public/is-used-control.test.ts — Tests for is-used-control: unticked, disabled and fieldset-disabled controls are skipped.
src/server/forms/public/is-used-control.ts — Whether a posted control counts: not an unticked radio or checkbox, not a disabled control.
src/server/forms/public/shift-person-choices.test.ts — Tests for shift-person-choices: a later person moves up one, the removed person's choice is cleared, others stay.
src/server/forms/public/shift-person-choices.ts — Moves a "new-person" choice of a section-sourced dropdown (outside the section, or one per entry inside it) up when an earlier entry is removed, clears the removed person's choice, and clears every choice when the removed place is not known
src/server/forms/public/apply-field-rules.test.ts — Test: the browser rules hide and disable questions from what is entered
src/server/forms/public/apply-field-rules.ts — Hides and disables the public form's questions whose rules fail, also from answers saved on other pages, and returns the hidden keys (runs in the browser)
src/server/forms/public/apply-always-today.test.ts — Tests for applyAlwaysToday
src/server/forms/public/apply-always-today.ts — Sets today on every date question that is always today, whatever was posted; in a repeating section every entry gets today (counted from the section's other questions)
src/server/forms/public/answers-for-rules.ts — The answers the rules and page planning see: posted and kept answers plus hidden and read-only defaults and file markers
src/server/forms/public/page-problem-keys.ts — The questions that stop Continue on a page: ones with an error (an entry error counts for its question) and ones whose ID number was typed wrong and cleared (or any cleared ID of a required question)
src/server/forms/public/page-problem-keys.test.ts — Tests for page-problem-keys.
src/server/forms/public/dropped-id-keys.ts — The questions holding an ID dropped for an out-of-date page (for the plain notice)
src/server/forms/public/dropped-id-keys.test.ts — Tests for dropped-id-keys.
src/server/forms/public/section-entry-counts.ts — How many entries each repeating section holds, from its start count or its members
src/server/forms/public/spread-section-defaults.ts — Gives every entry of a section the default of a question in it, keeping what an entry already holds
src/server/forms/public/text-default-of.ts — A text question's default as an answer (typed text or today), or nothing
src/server/forms/public/apply-unposted-defaults.test.ts — Tests for applyUnpostedDefaults
src/server/forms/public/apply-unposted-defaults.ts — Gives every hidden or read-only question with no answer its default (a read-only date that is always today gets today); in a section every blank slot gets it, and a list one slot short is padded to its entries
src/server/forms/public/fill-fixed-answers.ts — A saved draft's answers over the fixed defaults of read-only and hidden questions: a blank answer or a missing slot of a later entry shows the default
src/server/forms/public/fill-fixed-answers.test.ts — Tests for fill-fixed-answers.
src/server/forms/public/as-answer-record.ts — Stored answers as a record
src/server/forms/public/build-render-groups.test.ts — Tests: buildRenderGroups
src/server/forms/public/build-render-groups.ts — Groups the fields of a page into cards: a heading starts a card, an inline note joins (or starts) one, and a stand-alone paragraph or page break closes it
src/server/forms/public/check-draft-email-rate.ts — Says whether one more draft-link email is within the per-draft and per-form limits
src/server/forms/public/check-form-post-rate.ts — Per-address and per-form post limit
src/server/forms/public/clip-answer.ts — Trims a typed answer, turns CR LF into one line break and caps it at the length given (the caller always says which)
src/server/forms/public/contact-link-id-from-form.ts — Contact link id for a token, if it belongs to this form
src/server/forms/public/decrypt-stored-slot.ts — The ID number held in one stored entry slot, decrypted, or blank when it cannot be read
src/server/forms/public/draft-email-rate-rules.test.ts — Tests: draft email limits
src/server/forms/public/draft-email-rate-rules.ts — Emails sent with a saved draft's link: per draft and per form, in an hour
src/server/forms/public/draft-id-from-form.ts — Draft id for a token, if it belongs to this form
src/server/forms/public/draft-token-from-form.ts — Draft token from a posted form
src/server/forms/public/entry-columns.ts — Each question of a section as a list of exactly the given number of slots, so add and remove keep every question in step
src/server/forms/public/entry-id-state.test.ts — Tests for entry-id-state: per entry: whether the draft holds an ID number, a cleared one.
src/server/forms/public/entry-id-state.ts — Per entry: whether the draft holds an ID number, a cleared one, or none (the page never gets the ID itself)
src/server/forms/public/entry-id-states.test.ts — Tests for entry-id-states: per ID number question inside a section: what the draft holds for each entry.
src/server/forms/public/entry-id-states.ts — Per ID number question inside a section: what the draft holds for each entry
src/server/forms/public/entry-id-messages.ts — The reason each refused ID number in a section was refused, filed under that person's key
src/server/forms/public/entry-id-messages.test.ts — Tests that a refusal reason is filed under the person's own key
src/server/forms/public/entry-of-input-name.ts — Reads the entry number from a control name like answer:ROLE#2
src/server/forms/public/question-of-input-name.ts — Reads the question key from a control name like answer:ROLE#2
src/server/forms/public/entry-option-answers.ts — Narrows the answers to one person's entry when judging a choice's show rule
src/server/forms/public/apply-option-rules-entries.test.ts — Tests choice show rules judged per person inside a repeating section
src/server/forms/public/file-input-name.ts — Input name for a file answer
src/server/forms/public/filter-faq-items.test.ts — Tests: filterFaqItems
src/server/forms/public/filter-faq-items.ts — Which FAQ questions match a search
src/server/forms/public/first-wrong-key.test.ts — Tests for first-wrong-key: the first question with an error in the order the page shows them.
src/server/forms/public/first-wrong-key.ts — The first question with an error in the order the page shows them, a section's own line first, then its entries
src/server/forms/public/form-access-for.ts — Open, closed or hidden for a post
src/server/forms/public/form-access-state.test.ts — Tests for the form access state
src/server/forms/public/form-access-state.ts — Access rule: draft or deleted hidden, archived or paused closed
src/server/forms/public/form-body-limit.ts — 60 MB cap on form post bodies
src/server/forms/public/form-notice-code.ts — Notice codes for the public page (including stopped, entries kept after an add or remove, and ids-dropped)
src/server/forms/public/form-notice-text.ts — Sentence for each notice code, including emailing the saved link
src/server/forms/public/form-page-path.test.ts — Tests for public form page addresses
src/server/forms/public/form-page-path.ts — Builds /f/<publicId> paths, with ?page=, ?review=1 and ?step=1
src/server/forms/public/form-post-target.ts — Resolved form target of a post
src/server/forms/public/form-rate-rules.ts — Post limits per address and per form
src/server/forms/public/form-string.ts — Non-empty text from a posted form
src/server/forms/public/handle-save-draft-post.ts — Save-draft post: answers and attached files (a page's own questions on a paged form)
src/server/forms/public/handle-submit-post.ts — Submit post: calls submitPublicForm (a date that is always today is set to today); on a paged form the other pages' answers come from the draft; goes on to a later page that an answer has just brought in; refuses a page or review post whose draft is gone
src/server/forms/public/handle-upload-post.ts — Upload post: one question's files (a page's own questions on a paged form), counted against the files already kept
src/server/forms/public/handle-email-draft-post.ts — "Email me this link": sends a saved draft's resume link to an address the respondent types; every answer keeps the page the person was on
src/server/forms/public/handle-remove-file-post.ts — Removes one kept file from a draft; on a paged form only the page posted is replaced (the other pages stay) and the page parameter is kept
src/server/forms/public/initial-answers.test.ts — Tests for initialAnswers
src/server/forms/public/initial-answers.ts — The answers a page starts with: a fresh page gets defaults and preselected choices; a resumed draft keeps what it holds and gets the fixed defaults of read-only and hidden questions under it
src/server/forms/public/is-contact-link-open.test.ts — Tests for the personal link open check
src/server/forms/public/is-contact-link-open.ts — Open check for a personal link
src/server/forms/public/kept-file-counts.ts — How many files the posted draft already keeps for each file question (nothing without a live draft)
src/server/forms/public/load-contact-link.ts — Personal link row for a form
src/server/forms/public/load-draft-uploads.ts — Files kept on a draft, with name and size
src/server/forms/public/load-form-draft.ts — Live draft answers and expiry, whether it is only a carry draft, which questions its pages have shown, and its personal link
src/server/forms/public/load-form-fields.ts — Questions in order, with ID flag, choices, hint, tooltip, info block, FAQ blocks, width and stored rules
src/server/forms/public/load-form-row.ts — Form row in the ctx workspace
src/server/forms/public/make-form-public-ctx.ts — Form-link ctx for public work
src/server/forms/public/merge-stored-entry-ids.test.ts — Tests for merge-stored-entry-ids: a blank ID number slot in a section takes the one saved on the draft for the same entry.
src/server/forms/public/merge-stored-entry-ids.ts — A blank ID number slot in a section takes the one saved on the draft for the same entry, so the one submit path can encrypt it again
src/server/forms/public/merge-stored-id-answers.test.ts — Tests for keeping a stored ID answer when the field is left blank
src/server/forms/public/merge-stored-id-answers.ts — Blank ID keeps the stored value, decrypted for submit (IDs inside a repeating section are merged slot by slot elsewhere)
src/server/forms/public/notice-code-of-form-error.ts — Maps an error to a notice code (a stop block is stopped)
src/server/forms/public/omit-id-number-answers.test.ts — Tests for dropping ID answers before a page is shown
src/server/forms/public/omit-id-number-answers.ts — Drops ID answers before showing a page
src/server/forms/public/parse-form-notice.test.ts — Tests for reading the notice code in the page address
src/server/forms/public/parse-form-notice.ts — Notice code from the query
src/server/forms/public/entry-id-stamps.test.ts — Tests for entry-id-stamps: empty with no saved ID, set with one.
src/server/forms/public/entry-id-stamps.ts — The stamp of the saved ID numbers of each section, for the page to post back.
src/server/forms/public/plain-text-of-html.test.ts — Tests: plainTextOfHtml
src/server/forms/public/plain-text-of-html.ts — Every tag removed, script and style text dropped, entities decoded once, whitespace collapsed
src/server/forms/public/posted-entry-count.ts — The entry count a post carries for a section (0 to 50), or null when the post does not carry the section
src/server/forms/public/public-form-view.ts — Types for a public question: hint, tooltip, info block, FAQ, width and stored rules
src/server/forms/public/read-attached-uploads.test.ts — Tests for readAttachedUploads
src/server/forms/public/read-attached-uploads.ts — Reads the files attached to a post, each held to its question's size, types and file count
src/server/forms/public/read-entries-change.ts — The button pressed: add:<start> or remove:<start>:<entry>; anything else is no change
src/server/forms/public/read-entries-of.test.ts — Tests for read-entries-of: only ticked radios and checkboxes count, and a disabled control is left out.
src/server/forms/public/read-entries-of.ts — The posted values of one question by entry, or its single legacy control
src/server/forms/public/read-entry-rule-answers.ts — A question inside a section as one answer per entry, so a rule outside the section reads the same list the server does.
src/server/forms/public/read-field-hint.test.ts — Tests: readFieldHint
src/server/forms/public/read-field-hint.ts — The subtext of a question, shown under its label (Oakcloud showed it as the hint)
src/server/forms/public/read-field-tooltip.test.ts — Tests: readFieldTooltip
src/server/forms/public/read-field-tooltip.ts — The help text as a tooltip
src/server/forms/public/read-form-upload-file.test.ts — Tests for readFormUploadFile
src/server/forms/public/read-form-upload-file.ts — Reads one posted file and holds it to its question's size and types, by its content
src/server/forms/public/read-id-stamps.test.ts — Tests for read-id-stamps: reads idstamp:<key> fields only.
src/server/forms/public/read-id-stamps.ts — The stamps of saved ID numbers the page was drawn with, one per section.
src/server/forms/public/read-info-block.test.ts — Tests: readInfoBlock
src/server/forms/public/read-info-block.ts — A stored info block (a PARAGRAPH or HTML field) as the public page and the preview read it
src/server/forms/public/read-posted-answer.test.ts — Tests for readPostedAnswer
src/server/forms/public/read-posted-answer.ts — Reads the posted value of one text-like question (a split phone and a time with its zone are joined)
src/server/forms/public/read-rule-answers.test.ts — Test: typed text is trimmed like the server before rules run
src/server/forms/public/read-rule-answers.ts — Reads the answers from the rendered controls for the rules, trimmed like the server (runs in the browser); a dropdown's typed wording is read as its stored value
src/server/forms/public/relax-rule-fields.test.ts — Test: every question is kept and one with a rule is never browser-required
src/server/forms/public/relax-rule-fields.ts — Every question for a page, with those a rule affects not browser-required
src/server/forms/public/repeat-anchor-id.test.ts — Tests for repeat-anchor-id: the page id of a repeating section or one of its entries.
src/server/forms/public/repeat-anchor-id.ts — The page id of a repeating section or one of its entries, for the link back after an add or remove
src/server/forms/public/run-page-rules.test.ts — Tests for run-page-rules: a question hidden in an entry stays hidden after the whole sequence, and an outside question follows the entries that show it.
src/server/forms/public/run-page-rules.ts — One pass of the page's browser rules in the order the page runs them: form rules, entry rules, section-fed dropdown choices.
src/server/forms/public/resolve-contact-link-token.ts — RAW read: contact link by token hash, ids only
src/server/forms/public/resolve-draft-token.ts — RAW read: draft by token hash, ids only
src/server/forms/public/resolve-form-by-public-id.ts — RAW read: form by public id, ids only
src/server/forms/public/run-form-post.ts — Shared order for public form posts; page steps have their own rate limit (a step with a file also counts against the post limit); a failed post opens the page it came from; remembers or forgets the carry draft's cookie
src/server/forms/public/sanitize-form-html.ts — Sanitizes HTML form content to what Oakcloud used: tables, spans, lists, headings, links (new tab, noopener) and https images; no style, class or script
src/server/forms/public/sanitize-form-html.test.ts — Tests: sanitizeFormHtml: content that must survive
src/server/forms/public/schemas.ts — Zod for public id and token
src/server/forms/public/see-other.ts — A 303 back to a page, with an optional cookie
src/server/forms/public/static-field-types.ts — Question types that take no answer
src/server/forms/public/answers-with-unvisited-defaults.test.ts — Test: defaults on unvisited pages, never put back once cleared
src/server/forms/public/answers-with-unvisited-defaults.ts — A draft's answers plus the preselected choices of questions its pages have not shown
src/server/forms/public/build-form-draft-cookie.test.ts — Test: a session cookie while it holds a draft, removed when there is none
src/server/forms/public/build-form-draft-cookie.ts — The session cookie that keeps a carry draft's token, or removes it
src/server/forms/public/check-form-step-rate.test.ts — Test: limits, separate buckets, no address
src/server/forms/public/check-form-step-rate.ts — Says whether a Continue or Back post is within its limits, and records it
src/server/forms/public/draft-cookie-for-redirect.test.ts — Test: remembering, forgetting and reading the draft cookie
src/server/forms/public/draft-cookie-for-redirect.ts — The cookie to send with a post's redirect: remember a step's draft, forget a finished response
src/server/forms/public/form-draft-cookie-name.ts — Name of the cookie that remembers a form's carry draft
src/server/forms/public/form-has-file.test.ts — Test: empty file inputs do not count
src/server/forms/public/form-has-file.ts — Whether a posted form carries a file
src/server/forms/public/form-step-rate-rules.ts — Rate limits for Continue and Back posts
src/server/forms/public/form-stopped-error.test.ts — Test: the error carries its keys and maps to the stopped notice
src/server/forms/public/form-stopped-error.ts — The error for a Continue or submit refused by a stop block
src/server/forms/public/handle-form-logo.ts — The firm's logo for a public form's page (404 unless the form shows it)
src/server/forms/public/handle-step-post.ts — Continue and Back on a paged form: saves the page on a carry draft, checks it, opens the next page, the review, or (when later pages are all hidden) the same page to submit
src/server/forms/public/has-later-page.ts — Whether a visible page comes after the page a post came from, with the answers as they stand
src/server/forms/public/has-later-page.test.ts — Tests for has-later-page.
src/server/forms/public/has-public-form-logo.ts — Whether the form's workspace has a logo to show
src/server/forms/public/has-submission-for-token.ts — Whether the response a page's one-time token stands for is already stored
src/server/forms/public/keep-answers-on-draft.test.ts — Test: what is kept, wrong answers, files, onlyKeys
src/server/forms/public/keep-answers-on-draft.ts — Keeps typed answers and files on a draft (valid ones saved, wrong ones' text kept); used by a failed post and by Continue and Back
src/server/forms/public/page-of-failed-post.ts — The page to open again after a post that did not go through
src/server/forms/public/pages/find-active-stops.test.ts — Test: showing, hidden, HTML never stops
src/server/forms/public/pages/find-active-stops.ts — The info blocks that stop progress and are showing
src/server/forms/public/pages/hidden-for-stops.ts — Hidden keys for the stop check, judging notices inside repeating sections per person
src/server/forms/public/pages/hidden-for-stops.test.ts — Tests which people in a section stop the form
src/server/forms/public/pages/find-page-of-field.test.ts — Test: found, not found, static block, repeat entry
src/server/forms/public/pages/find-page-of-field.ts — The page that holds a question (a repeat entry's error finds its section's page)
src/server/forms/public/pages/first-stop-page.test.ts — Test: none, a stop, a hidden page
src/server/forms/public/pages/first-stop-page.ts — The first visible page that holds a showing stop block
src/server/forms/public/pages/merge-page-answers.test.ts — Test: the posted page wins, the rest comes from the draft
src/server/forms/public/pages/merge-page-answers.ts — A page post's answers on top of the draft's other answers (ID numbers merged separately)
src/server/forms/public/pages/neighbour-page.test.ts — Test: skipping hidden pages, the ends
src/server/forms/public/pages/neighbour-page.ts — The next or previous visible page
src/server/forms/public/pages/pick-current-page.test.ts — Test: unknown, hidden and past-stop pages
src/server/forms/public/pages/pick-current-page.ts — The page to show for ?page= (skips hidden pages, stops at a stop block)
src/server/forms/public/pages/plan-form-pages.test.ts — Test: breaks, hidden breaks, dividers, repeat markers, visible pages
src/server/forms/public/pages/plan-form-pages.ts — Splits a form into pages at its page breaks (a rule-hidden break does not split; a divider is not a page)
src/server/forms/public/pages/read-post-scope.test.ts — Test: scopes, forged keys, a page with no question
src/server/forms/public/pages/read-post-scope.ts — Which part of the form a post carries: all, one page's questions (a page post never becomes a whole-form post; the markers of a repeating section on the page ride along), or the review
src/server/forms/public/read-form-draft-cookie.ts — The draft token a request's cookie carries for a form
src/server/forms/public/read-public-form-logo.test.ts — Test: no logo, a logo
src/server/forms/public/read-public-form-logo.ts — Reads the workspace logo for a public form page, with no staff permission
src/server/forms/public/read-seen-keys.ts — The questions a draft's pages have already shown
src/server/forms/public/save-draft-after-invalid.ts — Keeps the answers of a post that did not go through on a draft and answers the page to open (the first wrong page of a paged form)
src/server/forms/public/scoped-fields-of.ts — The questions a post carries: all, one page's, or none (review)
src/server/forms/public/submit-public-form.ts — Assembles answers and files (a hidden question's default, several files per question, restoring saved ID numbers, in sections too), refuses while a stop block shows, calls submitFormAnswers
src/server/forms/public/with-file-markers.test.ts — Test: files count as answers, the input is unchanged
src/server/forms/public/with-file-markers.ts — The answers with a marker for each question that has a stored file, for the rules
src/server/forms/publish-form.ts — Publishes the form: its public link serves the current questions
src/server/forms/read-ai-review.test.ts — Tests: readAiReview
src/server/forms/read-ai-review.ts — The review an earlier system stored in metadata.aiReview, read with its limits
src/server/forms/read-draft-upload.ts — The bytes of one file a saved draft holds
src/server/forms/read-field-mapping.ts — The record field a form field is mapped onto, or null when it is not mapped
src/server/forms/read-options-column.test.ts — Tests for readOptionsColumn
src/server/forms/read-options-column.ts — Reads the options column of a question: the choices (through the lib reader), the record mapping and the preset
src/server/forms/read-preset-options.ts — The entries of a preset list as stored
src/server/forms/remind-draft.ts — emails the resume link of a saved draft; the audit row is written first as a reservation (throttles count it at once, a certain failure cancels it); a send that may have gone out keeps it and returns maybeSent
src/server/forms/remove-draft-upload.ts — Removes one file a draft kept for a file question, before the draft is submitted
src/server/forms/reservation-key-of.ts — the key tying a failed draft-reminder audit row to its reservation row
src/server/forms/remove-form-field.ts — Removes a question and closes the gap in the order; refused while another rule reads it; a repeating section marker goes with its partner
src/server/forms/remove-repeat-section.ts — Removes a repeating section's two markers (or a lone one), keeps the questions and closes the positions, with an audit entry
src/server/forms/remove-field-rule.ts — Removes an imported show or hide rule on purpose, with an audit entry
src/server/forms/reorder-form-fields.ts — Sets the question order to the ids given; refuses only a move that newly breaks a rule, or that unpairs a repeating section or puts an upload, signature or name check inside one
src/server/forms/repeat-schemas.test.ts — Tests for repeat-schemas: zod schemas for adding, saving and removing a repeating section.
src/server/forms/repeat-schemas.ts — Zod schemas for adding, saving and removing a repeating section
src/server/forms/repeat/assert-allowed-in-section.test.ts — Tests for assert-allowed-in-section: refuses a reorder that puts an upload.
src/server/forms/repeat/assert-allowed-in-section.ts — Refuses a reorder that puts an upload, signature or name check inside a repeating section
src/server/forms/repeat/assert-sections-paired.test.ts — Tests for assert-sections-paired: refuses a reorder that leaves a repeating section without its start or end (an odd imported form can still be reordered).
src/server/forms/repeat/assert-sections-paired.ts — Refuses a reorder that leaves a repeating section without its start or end (an odd imported form can still be reordered)
src/server/forms/repeat/blank-entry-value.test.ts — Tests for blank-entry-value: the empty value of one entry slot: an empty list for multiple choice.
src/server/forms/repeat/blank-entry-value.ts — The empty value of one entry slot: an empty list for multiple choice, otherwise empty text
src/server/forms/repeat/blank-hidden-entries.test.ts — Tests for blank-hidden-entries: the hidden slot is emptied and the input is not changed.
src/server/forms/repeat/blank-hidden-entries.ts — The answers with the slots a question's own rule hides in an entry emptied, for judging rules outside the section.
src/server/forms/repeat/build-repeat-entries.test.ts — Tests for build-repeat-entries: the staff view of a section.
src/server/forms/repeat/build-repeat-entries.ts — The staff view of a section: one card per stored entry titled with the entry label, with readable values (also an imported file, signature or name check), a drawn signature's picture and section-sourced names; each row carries its question key
src/server/forms/repeat/count-entries.test.ts — Tests for count-entries: how many entries are stored for a section (the longest list), not clamped.
src/server/forms/repeat/count-entries.ts — How many entries are stored for a section (the longest list), not clamped
src/server/forms/repeat/draft-slot-value.ts — What a draft keeps for one entry slot: typed text kept (up to its own limit), a wrong choice cleared, a wrong ID number marked cleared, a blank ID keeps the saved one (an optional ID asked again may be left blank)
src/server/forms/repeat/draft-slot-value.test.ts — Tests for draft-slot-value.
src/server/forms/repeat/dropped-id-mask.ts — What a draft shows for a saved ID number dropped because the page was out of date
src/server/forms/repeat/drop-id-number-link.ts — Takes the link to an ID number question out of a section-fed dropdown, so people are offered by place (new-person:<n>), never by number
src/server/forms/repeat/drop-id-number-link.test.ts — Tests for drop-id-number-link.
src/server/forms/repeat/entry-context.test.ts — Tests for entry-context: the answers as one entry sees them.
src/server/forms/repeat/entry-context.ts — The answers as one entry sees them: the section's questions replaced by that entry's slot, everything else as is
src/server/forms/repeat/entry-field-key.test.ts — Tests for entry-field-key: the control and error key of a question inside entry n (name#1).
src/server/forms/repeat/entry-field-key.ts — The control and error key of a question inside entry n (name#1)
src/server/forms/repeat/entry-hard-max.test.ts — Tests for entry-hard-max: the most entries a repeating section can ever hold (50)
src/server/forms/repeat/entry-hard-max.ts — The most entries a repeating section can ever hold (50)
src/server/forms/repeat/format-scaled.ts — Writes a scaled whole number back as a plain decimal with trailing zeros cut
src/server/forms/repeat/has-entry-content.test.ts — Tests for has-entry-content: true when an entry slot holds something: visible text, a number.
src/server/forms/repeat/has-entry-content.ts — True when an entry slot holds something: visible text, a number, an object or a list with something in it
src/server/forms/repeat/has-role-entry.ts — True when a role answer for one entry is filled in
src/server/forms/repeat/id-stamp.test.ts — Tests for id-stamp: empty with no saved ID, changes on a remove and an add, never holds the encrypted text.
src/server/forms/repeat/id-stamp.ts — A short stamp of which saved ID numbers a draft holds in one section and in which entry (a blank slot at the end does not count), so an out of date page cannot pair an ID with the wrong person.
src/server/forms/repeat/initial-entry-total.ts — The running total as the server draws it: the total question summed over the entries no rule hides
src/server/forms/repeat/is-cleared-slot.test.ts — Tests for is-cleared-slot: only the cleared marker counts.
src/server/forms/repeat/is-cleared-slot.ts — True for the marker a draft keeps for an ID number slot the person cleared.
src/server/forms/repeat/is-object-record.ts — True for a plain object (not a list, not null)
src/server/forms/repeat/is-refused-in-section.test.ts — Tests for is-refused-in-section: true for the question types Oakcloud refused inside a section: upload.
src/server/forms/repeat/is-refused-in-section.ts — True for the question types Oakcloud refused inside a section: upload, signature and name check
src/server/forms/repeat/is-repeat-end.ts — True for a repeating section's end marker
src/server/forms/repeat/is-repeat-start.ts — True for a repeating section's start marker
src/server/forms/repeat/is-repeat-unsupported.test.ts — Tests for is-repeat-unsupported: true for the types not answered inside a section: upload, signature.
src/server/forms/repeat/is-repeat-unsupported.ts — True for the types not answered inside a section: upload, signature, name check and hidden
src/server/forms/repeat/is-stored-id-slot.test.ts — Tests for is-stored-id-slot: true for an ID number slot already kept on the draft ({ masked, encrypted }).
src/server/forms/repeat/is-stored-id-slot.ts — True for an ID number slot already kept on the draft ({ masked, encrypted })
src/server/forms/repeat/name-repeat-choice.ts — A dropdown fed from a repeating section stores an id: this gives the person's name for one answer or one slot per entry
src/server/forms/repeat/name-repeat-choice.test.ts — Tests: a section-fed dropdown shows the name, per slot too, and a plain dropdown is left alone
src/server/forms/repeat/label-of.ts — A question's label, or its key when it has none
src/server/forms/repeat/members-hidden-in-all-entries.ts — The section questions that no entry shows
src/server/forms/repeat/list-section-problems.test.ts — Tests for list-section-problems: plain-words problems with a form's sections: a start with no end.
src/server/forms/repeat/list-section-problems.ts — Plain-words problems with a form's sections: a start with no end, an end with no start, an upload or signature inside one
src/server/forms/repeat/parse-scaled.ts — Reads a typed number as a whole number scaled by a million (no float), or null when it is not a number
src/server/forms/repeat/prune-entry-answers.test.ts — Tests for prune-entry-answers: which questions each entry's own rules hide (the keys name#1 and so on).
src/server/forms/repeat/prune-entry-answers.ts — Which questions each entry's own rules hide (the keys name#1 and so on)
src/server/forms/repeat/read-entry-value.test.ts — Tests for read-entry-value: one entry's stored value from a section list, an older single row.
src/server/forms/repeat/read-entry-value.ts — One entry's stored value from a section list, an older single row, or a flat multiple-choice list
src/server/forms/repeat/read-repeat-sections.test.ts — Tests for read-repeat-sections: groups a form's questions into repeating sections between their start and end markers.
src/server/forms/repeat/read-repeat-sections.ts — Groups a form's questions into repeating sections between their start and end markers
src/server/forms/repeat/read-repeat-settings.test.ts — Tests for read-repeat-settings: a section's fewest and most entries.
src/server/forms/repeat/read-repeat-settings.ts — A section's fewest and most entries, labels and running total from its start marker, with Oakcloud's limits and defaults
src/server/forms/repeat/repeat-dropdown-options.test.ts — Tests for repeat-dropdown-options: the choices of a dropdown that reads a section's names.
src/server/forms/repeat/repeat-dropdown-options.ts — The choices of a dropdown that reads a section's names, leaving out corporate and role-less entries
src/server/forms/repeat/repeat-types.ts — Types of a repeating section and its settings
src/server/forms/repeat/resolve-dynamic-choices.test.ts — Tests for resolve-dynamic-choices: gives each section-sourced dropdown its choices from the answers; returns the same list when nothing changes.
src/server/forms/repeat/resolve-dynamic-choices.ts — Gives each section-sourced dropdown its choices from the answers (a person with a known ID is accepted by ID or as new-person:<n>); returns the same list when nothing changes
src/server/forms/repeat/resolve-repeat-choice-label.test.ts — Tests for resolve-repeat-choice-label: the name a section-sourced dropdown's stored id or new-person place stands for.
src/server/forms/repeat/resolve-repeat-choice-label.ts — The name a section-sourced dropdown's stored value stands for: an ID, or a place ("new-person:<n>") read from the names
src/server/forms/repeat/reimpose-dropped-ids.ts — After an out-of-date page is saved, keeps its dropped ID slots marked asked again when they came back blank, never more slots than people
src/server/forms/repeat/reimpose-dropped-ids.test.ts — Tests for reimpose-dropped-ids.
src/server/forms/repeat/shift-stored-entries.test.ts — Tests for shift-stored-entries: closes the gap one removed entry leaves in a section's stored lists.
src/server/forms/repeat/shift-stored-entries.ts — Closes the gap one removed entry leaves in a section's stored lists
src/server/forms/repeat/stale-id-sections.test.ts — Tests for stale-id-sections: a differing stamp is stale, a missing or matching one is not checked.
src/server/forms/repeat/stale-id-sections.ts — The sections whose posted stamp no longer matches the stored draft.
src/server/forms/repeat/stored-value-text.test.ts — Tests for stored-value-text: file, signature and plain values.
src/server/forms/repeat/stored-value-text.ts — One stored slot of a section question as text for staff, with an imported file as a count and a signature as Signed (a typed name as typed).
src/server/forms/repeat/sum-entry-total.test.ts — Tests for sum-entry-total: adds the entries' numbers exactly (no float) and says whether they match the target.
src/server/forms/repeat/sum-entry-total.ts — Adds the entries' numbers exactly (no float) and says whether they match the target
src/server/forms/repeat/validate-repeat-entries.test.ts — Tests for validate-repeat-entries: checks every entry of every shown section: required, rules.
src/server/forms/repeat/validate-repeat-entries.ts — Checks every entry of every shown section: required, rules, choices and the fewest and most; a draft keeps what was typed
src/server/forms/repeat/wrong-id-mask.ts — What a draft shows for an ID number typed wrong and cleared
src/server/forms/repeat/walk-answer-items.test.ts — Tests for walk-answer-items: a form's rows for a staff view with each repeating section as one item holding its entry cards.
src/server/forms/repeat/walk-answer-items.ts — A form's rows for a staff view with each repeating section as one item holding its entry cards
src/server/forms/repeat/without-section-ids.test.ts — Tests for without-section-ids: each saved ID becomes the marker, the rest stays, the input is unchanged.
src/server/forms/repeat/without-section-ids.ts — The stored answers with every saved ID number of one section, and every entry the posted page showed, turned into the "asked again" marker
src/server/forms/rules/assert-uneditable-rule-kept.test.ts — Test: assertUneditableRuleKept
src/server/forms/rules/assert-uneditable-rule-kept.ts — Keeps a rule the editor cannot change unless the person asks to replace it
src/server/forms/rules/classify-field-rule.test.ts — Test: which stored rules can be checked, the reason when not, and which rules the editor cannot hold
src/server/forms/rules/classify-field-rule.ts — Says whether a show or hide rule is none, supported, or why it cannot be checked
src/server/forms/rules/condition-input-schema.test.ts — Test: conditionInputSchema
src/server/forms/rules/condition-input-schema.ts — The show or hide rule a client may send with a question: Oakportal's { fieldKey, equals } shape, or an and/or group of up to 25 such leaves, nested at most four group
src/server/forms/rules/condition-model.ts — The editable shape of a show or hide rule: one or more groups, each group joins its rules with and/or, and the groups are joined with or
src/server/forms/rules/describe-field-rule.test.ts — Test: rules in plain words
src/server/forms/rules/describe-field-rule.ts — A show or hide rule in plain words for the builder
src/server/forms/rules/evaluate-field-rule.test.ts — Table and property tests for the rule evaluator, both formats
src/server/forms/rules/evaluate-field-rule.ts — The one evaluator of show or hide rules, as Oakcloud evaluates them
src/server/forms/rules/find-condition-order-problems.test.ts — Test: findConditionOrderProblems
src/server/forms/rules/find-condition-order-problems.ts — Finds the questions whose show or hide rule reads a question that is missing, below it, or itself
src/server/forms/rules/find-rules-on-nested-choices.test.ts — Test: nested, top-level and and-rule cases
src/server/forms/rules/find-rules-on-nested-choices.ts — Questions whose rule waits for a choice nested under another choice
src/server/forms/rules/is-empty-rule-value.ts — Whether an answer counts as empty for a rule
src/server/forms/rules/is-uneditable-rule.test.ts — Test: isUneditableRule
src/server/forms/rules/is-uneditable-rule.ts — True for a rule that is there (not "none") but cannot be shown in the editor: an imported or malformed rule the model cannot hold
src/server/forms/rules/prune-hidden-answers.test.ts — Table and property tests for dropping hidden answers
src/server/forms/rules/prune-hidden-answers.ts — Drops the answers of hidden questions and says which questions are hidden; the questions inside a shown repeating section are judged entry by entry elsewhere
src/server/forms/rules/read-condition-groups.test.ts — Test: readConditionGroups
src/server/forms/rules/read-condition-groups.ts — Reads a stored show or hide rule into the editable model
src/server/forms/rules/resolve-condition-tree-values.test.ts — Test: resolveConditionTreeValues
src/server/forms/rules/resolve-condition-tree-values.ts — Turns the wording a person typed or picked in a rule into the stored value, leaf by leaf, through the choice list of the question the leaf reads
src/server/forms/rules/resolve-condition-value.test.ts — Test: value kept, wording resolved, unknown or ambiguous refused
src/server/forms/rules/resolve-condition-value.ts — Turns a rule's picked choice wording into the choice's stored value (text kept for non-choice questions); refuses unknown text
src/server/forms/rules/rewrite-rule-key.test.ts — Test: rewriteRuleKey
src/server/forms/rules/rewrite-rule-key.ts — Renames every fieldKey in a condition (a group, or a rule in either leaf shape) and returns a copy
src/server/forms/rules/rule-affected-keys.ts — Keys of the questions a show or hide rule can affect
src/server/forms/rules/rule-field-keys.test.ts — Test: simple, nested and garbage rules
src/server/forms/rules/rule-field-keys.ts — Every question key a show or hide rule reads, at any depth
src/server/forms/rules/rule-field-of.test.ts — Test: a dropdown carries its choices, other questions do not
src/server/forms/rules/rule-field-of.ts — The part of a question the browser rules need, with a dropdown's choices
src/server/forms/rules/view-hidden-keys.ts — Hidden and unanswered questions to leave out of a staff view
src/server/forms/resolve-ai-warning.ts — Clears a response's AI warning with a reason
src/server/forms/rules/write-condition-groups.roundtrip.test.ts — Test: the writer must not change what a rule means
src/server/forms/rules/write-condition-groups.test.ts — Test: writeConditionGroups
src/server/forms/rules/write-condition-groups.ts — Writes the editable model back to the stored shape
src/server/forms/save-form-draft.ts — Saves a part-finished response; a new draft gets a resume token and the form's lifetime, and a save never cuts back a later date staff gave; a page post replaces only its own questions and notes which it has shown; a carry draft lasts a week until the person saves; a removed entry closes the gap in a section's saved ID numbers
src/server/forms/save-option-preset.ts — Creates a reusable option list, or renames and rewrites one
src/server/forms/save-repeat-section.ts — Saves a repeating section's settings on its start marker in one transaction with its audit entry, keeping every other stored key
src/server/forms/schemas.ts — Zod schemas for the forms services (the question save takes the answer type and a rules patch)
src/server/forms/set-field-mapping.ts — Maps a question onto a record field, or clears the mapping
src/server/forms/set-field-option-preset.ts — Fills a choice question from a preset list (copying its entries), or detaches the question from its preset
src/server/forms/set-form-status.ts — Moves a form between draft, published and archived; publishing is refused for the blockers the readiness list names
src/server/forms/signature-answer-text.test.ts — Tests: signatureAnswerText
src/server/forms/signature-answer-text.ts — A drawn signature as plain words, so base64 never reaches a page, a PDF line or a search
src/server/forms/slugify.ts — URL-safe slug for a form name, used in the admin link
src/server/forms/store-form-upload.ts — Keeps one file answered to a file question and ties it to the form, question and draft; a question that takes one file replaces the earlier one
src/server/forms/submit-form-answers.ts — The one path for a finished response: validates, stores the submission (with the hash of the mapped ID number and company name check results rechecked on the server), links files and creates the intake proposal
src/server/forms/to-answer-fields.ts — The validator's view of each form field (with its stored rules), in position order
src/server/forms/to-field-key.test.ts — Tests for answer key creation from a label
src/server/forms/to-field-key.ts — The answer key for a field, derived from its label: "Full name" becomes "full_name"
src/server/forms/to-field-options-json.ts — The Json value written to the FormField.options column
src/server/forms/to-input-json.ts — Turns a plain value into the Json input type
src/server/forms/to-json-or-db-null.ts — Nullable Json columns need the Prisma sentinel for SQL NULL; a plain null is refused by Prisma
src/server/forms/to-proposal-field-rows.test.ts — Tests for proposal rows made from mapped answers
src/server/forms/to-proposal-field-rows.ts — One proposal field per mapped answer
src/server/forms/unpublish-form.ts — Takes the form back to draft: the public link stops taking answers
src/server/forms/update-form-settings.ts — Changes the name, description and tags of a form
src/server/forms/validate-draft-answers.test.ts — Test: a hidden question's answer is not checked on a draft
src/server/forms/validate-draft-answers.ts — Like validateFormAnswers, but a blank answer is accepted anywhere and the rules an unfinished answer fails are skipped; a repeating section keeps every entry, blank ones too
src/server/forms/validate-field-answer-context.test.ts — Tests: the answer check with a context (a half-finished save asks for nothing; no context changes nothing)
src/server/forms/validate-field-answer-rules.test.ts — Tests for validateFieldAnswer with the stored rules
src/server/forms/validate-field-answer.ts — Checks one answer against its field and its stored rules (length, text, number, date, email, phone, time zone) through the shared checker; a stored time reads as text
src/server/forms/validate-form-answers.test.ts — Tests for answer validation
src/server/forms/validate-form-answers.ts — Checks every visible answer against its field and rules, with the other answers and today, a repeating section entry by entry; a read-only question never blocks
src/server/forms/validate-list-answer.ts — Checks an answer that is a list of strings (check boxes, file ids): blanks dropped, choices must be on the list
src/server/forms/verify-upload-answers.ts — Checks that a file answer names only files this form stored for that question and not yet used
src/server/forms/write-field-positions.ts — Type of the scoped transaction client that sets question positions
src/server/forms/assert-condition-order.test.ts — Test: the condition-order check, for simple and group rules
src/server/forms/assert-condition-order.ts — Refuses form conditions (simple or group) that point at a missing or later question
src/server/forms/discard-form-upload.ts — Removes a form upload row and its stored bytes.
src/server/intake/appliers/applier-registry.ts — List of appliers (includes new company, add service and send envelope)
src/server/intake/appliers/build-company-profile-patch.ts — Builds company patch
src/server/intake/appliers/build-contact-patch.test.ts — Tests for contact patch
src/server/intake/appliers/build-contact-patch.ts — Builds contact patch, decrypts ID
src/server/intake/appliers/communication-applier.ts — Logs approved agent communication
src/server/intake/appliers/company-address-applier.ts — Registered address applier (setCompanyAddress)
src/server/intake/appliers/company-profile-applier.ts — Company profile applier (updateCompany)
src/server/intake/appliers/contact-applier.ts — Contact applier (updateContact)
src/server/intake/appliers/field-keys.ts — Field key prefixes and allow-lists
src/server/intake/appliers/fye-clear-reason-for-proposal.test.ts — Tests for the proposal year-end clear reason
src/server/intake/appliers/fye-clear-reason-for-proposal.ts — Reason text recorded when an accepted proposal clears a year end
src/server/intake/appliers/group-fields-by-applier.test.ts — Tests for grouping and claims
src/server/intake/appliers/group-fields-by-applier.ts — Groups fields by applier
src/server/intake/appliers/intake-applier.ts — Applier interface
src/server/intake/appliers/refuse-unsupported-resource.ts — Generic refusal
src/server/intake/appliers/resolve-field-applier.ts — Applier for a field key
src/server/intake/appliers/resolve-resource-applier.ts — Applier for a whole agent resource
src/server/intake/appliers/to-log-communication-input.ts — Proposal changes to log input
src/server/intake/appliers/unsupported-resource-message.ts — Refusal text
src/server/intake/appliers/contact-id-number-applier.ts — writes an accepted contact ID number, inferring the ID type or failing alone.
src/server/intake/apply-error-message.ts — Person-facing message for a failed change
src/server/intake/apply-outcome.test.ts — Tests for apply outcome
src/server/intake/apply-outcome.ts — What an apply run achieved: all, some or none of the accepted fields
src/server/intake/apply-proposal.ts — Applies accepted fields through appliers
src/server/intake/approve-agent-proposal.ts — Approves agent item with an applier
src/server/intake/assert-person-decision.ts — Only a signed-in person decides intake items
src/server/intake/is-auto-claim-live.ts — Whether the step that claimed fields is still writing them
src/server/intake/claim-pending-proposal.ts — Claims a pending proposal (APPROVED while applying) so two clicks cannot apply it twice
src/server/intake/settle-stale-auto-claim.ts — Settles the fields a stopped step left claimed, before a person acts or looks
src/server/intake/changes-after-relink.ts — An item's automation marks after a person changes its link
src/server/intake/company-names.ts — Company names for a list of proposals
src/server/intake/count-pending-intake.ts — Pending intake items, and those from agents, for the tab and dock badges
src/server/intake/decide-proposal-field.ts — Accept or reject one field
src/server/intake/bizfile-editable-fields.ts — The details of a BizFile new company that may be corrected before creating it
src/server/intake/edit-bizfile-company-field.ts — Corrects one detail of a BizFile new company (checked like createCompany, audited with the old value)
src/server/intake/extraction/address-same.ts — Address comparison
src/server/intake/extraction/address-value.ts — Address value shape
src/server/intake/extraction/bizfile-extraction-schema.ts — Zod schema of the AI reply
src/server/intake/extraction/bizfile-field-drafts.test.ts — Tests for drafts and flags
src/server/intake/extraction/bizfile-to-new-company-values.test.ts — Tests for bizfileToNewCompanyValues
src/server/intake/extraction/bizfile-to-new-company-values.ts — The newCompany values a BizFile reading gives: only what it states, never officers or ID numbers
src/server/intake/extraction/find-pending-new-company-proposal.ts — The id of a pending new-company proposal for a UEN, or null
src/server/intake/extraction/propose-bizfile-for-existing-company.ts — Applies a saved BizFile reading to the existing company with the same UEN: files it and writes the normal BizFile proposal (or opens the one already waiting), no second AI read
src/server/intake/load-created-company.ts — The company an intake item created, and whether its BizFile is filed under it
src/server/intake/extraction/record-new-company-bizfile.ts — Saves a BizFile read for a new company: a proposal for review, or the reason none is made (company exists, clash, already waiting)
src/server/intake/extraction/save-bizfile-reading.ts — Keeps a successful BizFile reading: the extraction row and the document cache
src/server/intake/extraction/bizfile-field-drafts.ts — One draft per changed value
src/server/intake/extraction/bizfile-flags.ts — UEN and duplicate flags
src/server/intake/extraction/bizfile-prompt.ts — ACRA BizFile prompt (v1)
src/server/intake/extraction/blank-to-null.ts — Empty strings to null
src/server/intake/extraction/extract-document-result.ts — Extraction result type
src/server/intake/extraction/extract-document.ts — Vault BizFile to AI to proposal
src/server/intake/extraction/extract-json-object.ts — Finds the JSON object in a reply
src/server/intake/extraction/extraction-constants.ts — Text limit and provider label
src/server/intake/extraction/load-company-snapshot.ts — Company as on file
src/server/intake/extraction/load-document-text.ts — Page text of a vault document
src/server/intake/extraction/parse-bizfile-reply.test.ts — Tests for reply parser
src/server/intake/extraction/parse-bizfile-reply.ts — Strict reply parser
src/server/intake/extraction/record-bizfile-extraction.ts — Saves reading and proposal
src/server/intake/extraction/record-failed-extraction.ts — Saves failed extraction
src/server/intake/extraction/to-nullable-json.ts — JsonNull for null Json values
src/server/intake/extraction/mask-id-numbers.test.ts — tests for the masking rules and the strings that must survive.
src/server/intake/extraction/mask-id-numbers.ts — masks NRIC/FIN and labelled passport numbers before text goes to the AI model.
src/server/intake/fallback-intake-title.ts — Title for untitled legacy proposals
src/server/intake/field-counts.ts — Field counts per proposal
src/server/intake/format-address.ts — An address value on one line: "12, Kopi Lane, #03-01, Singapore 049483"
src/server/intake/format-intake-value.test.ts — Tests for value display
src/server/intake/format-intake-value.ts — The text shown for a proposal value (lists and people included)
src/server/intake/get-intake-item.ts — One item with its fields
src/server/intake/intake-kind-label.ts — The pill text for one intake source, naming the automation an item came from.
src/server/intake/intake-kind-label.test.ts — The intake source label names the automation.
src/server/intake/intake-kind-plural.ts — The filter chip text for one source
src/server/intake/intake-kind-tone.ts — The colour of the source pill (mockup: Form blue, BizFile violet, Document and Email grey, Agent amber)
src/server/intake/intake-kind.test.ts — Tests for source kind helpers
src/server/intake/intake-kind.ts — Proposals written before the intake inbox have no sourceKind
src/server/intake/list-intake-items.ts — A page of pending items as a person reads it, with source counts
src/server/intake/list-intake-items-for-agents.ts — The same page for the tool list_intake_items: stored titles and the old fields only
src/server/intake/read-intake-page.ts — Reads a page of pending items as stored, with the count per source
src/server/intake/load-pending-proposal.ts — The proposal with its fields, when it is still waiting for a decision
src/server/intake/merge-apply-result.ts — Stores apply result beside changes
src/server/intake/parse-intake-kind-param.ts — Reads the ?source= search parameter
src/server/intake/read-id-number-value.ts — Returns the clear ID number for the applier only
src/server/intake/read-id-number-value.test.ts — Tests that the applier reads the clear ID number back and refuses a value with no encrypted part
src/server/intake/read-intake-flags.ts — Reads flags from changes
src/server/intake/refill-ssic-description.ts — A corrected SSIC code on the BizFile review brings its description from the workspace list
src/server/intake/reject-proposal.ts — Reject an item and its fields
src/server/intake/release-proposal-claim.ts — Puts a claimed proposal back to PENDING when nothing could be applied, so a person can try again
src/server/intake/schemas.ts — Zod schemas for the intake services
src/server/intake/summarize-changes.ts — Read-only lines for agent proposals
src/server/intake/assert-item-linked.ts — refuses to apply fields to a company or contact the item is not linked to.
src/server/intake/intake-link-needs.ts — which records (company, contact) the non-rejected fields of an item would write to.
src/server/intake/link-proposal-record.ts — links a pending intake item to a company or contact and recomputes its current values; a link a person changes is no longer marked as an automation's
src/server/intake/refuse-apply.ts — says why a claimed item cannot be applied: an error, `"REJECT_ALL"`, or null.

## E-signing fixes (batch B)
src/server/esigning/public/map-view-to-page.ts — maps wizard-view coordinates (rotation plus CropBox) into PDF page space.
src/server/esigning/public/map-view-to-page.test.ts — unit tests for the mapper and for stamping a rotated, cropped page.
src/server/esigning/public/completion-stale-cutoff.ts — the 15-minute stale-claim cutoff for completion runs.
src/server/esigning/public/next-artifact-version.ts — the next issued-artifact version, highest existing plus 1.
src/server/esigning/public/file-vault-copies.test.ts — test for file-vault-copies: one document per signed copy, no certificate document
src/server/admin-identity/all-grant-keys.ts — Every resource and action pair a role can hold
src/server/admin-identity/assert-admin-remains.ts — Refuses a change that would leave the workspace with no active Admin who can sign in
src/server/admin-identity/assert-holds-grants.ts — Nobody can give out, or manage, a permission they do not hold themselves
src/server/admin-identity/assert-holds-role-grants.ts — A person may only manage someone whose role holds no more than they do
src/server/admin-identity/assert-role-name-free.ts — Role names are unique per workspace
src/server/admin-identity/build-added-mail.ts — The notice for someone who already has an account and is added to another workspace
src/server/admin-identity/build-invite-mail.ts — invite mail text, says 7 days
src/server/admin-identity/build-permission-matrix.test.ts — Build permission matrix tests
src/server/admin-identity/build-permission-matrix.ts — One row per resource, one flag per action
src/server/admin-identity/build-set-password-link.ts — builds the set-password link on the reset page
src/server/admin-identity/count-active-admins.ts — counts active, passworded system Admins
src/server/admin-identity/create-role.ts — creates an empty custom role, audited
src/server/admin-identity/deactivate-member.ts — locks Admin memberships first; revokes the person agent tokens on suspend
src/server/admin-identity/delete-role.ts — deletes an unused custom role, audited
src/server/admin-identity/deliver-mail.ts — sendMail wrapper that logs and reports failure
src/server/admin-identity/derive-member-status.test.ts — unit test for status derivation
src/server/admin-identity/derive-member-status.ts — ACTIVE, INVITED or SUSPENDED from account and membership state
src/server/admin-identity/diff-grants.test.ts — unit test for diff and grant parsing
src/server/admin-identity/diff-grants.ts — added and removed grant keys
src/server/admin-identity/get-role-permissions.ts — one role with its permission matrix
src/server/admin-identity/grant-keys.ts — grant key format, action order, split helper
src/server/admin-identity/guard-last-admin.test.ts — unit test for the last-Admin rule
src/server/admin-identity/guard-last-admin.ts — pure last-Admin check
src/server/admin-identity/identity-client.ts — type of the raw identity client
src/server/admin-identity/invite-context.ts — invite input and result types
src/server/admin-identity/invite-existing-user.ts — adds an existing account to the workspace, sends notice
src/server/admin-identity/invite-new-user.ts — creates account, membership and set-password token
src/server/admin-identity/invite-user.ts — invite entry point, routes new or existing
src/server/admin-identity/is-admin-role.ts — system Admin role check
src/server/admin-identity/is-counted-admin.ts — counted-Admin predicate
src/server/admin-identity/is-unique-violation.ts — detects unique constraint failures
src/server/admin-identity/issue-set-password-token.ts — issues a set-password link using the invite TTL
src/server/admin-identity/last-admin-message.ts — shared last-Admin error message
src/server/admin-identity/list-roles.ts — roles with member and permission counts
src/server/admin-identity/list-workspace-users.ts — people in the workspace with status and last sign-in
src/server/admin-identity/load-member.ts — Membership with account, membership status and role (raw read)
src/server/admin-identity/load-role-grant-keys.ts — stored grants of a role as keys
src/server/admin-identity/load-role.ts — role of this workspace or NotFound
src/server/admin-identity/parse-grant-keys.ts — validates posted grants against resources and actions
src/server/admin-identity/reactivate-member.ts — Lifts a suspension in this workspace (Membership.status back to ACTIVE), audited
src/server/admin-identity/remove-member.ts — locks Admin memberships first; revokes the person agent tokens on remove
src/server/admin-identity/rename-role.ts — renames a custom role, audited
src/server/admin-identity/role-summary.ts — role list select and mapper (member, permission and distinct resource counts)
src/server/admin-identity/schemas.ts — Zod schemas for the identity admin services (invite, role, member)
src/server/admin-identity/set-role-permissions.ts — saves the matrix diff for a custom role, audited
src/server/admin-identity/split-grant-key.ts — "companies:READ" back into its resource and action
src/server/admin-identity/unlink-microsoft-account.ts — unlinkMicrosoftAccount(): forgets a member's stored Microsoft account id, audited (MICROSOFT_ACCOUNT_UNLINKED); their Microsoft sessions stop working (session rows are not ended, as a row cannot say how it was opened)
src/server/admin-identity/update-member-role.ts — locks Admin memberships before the last-Admin check
src/server/admin-identity/invite-ttl.ts — invite link lifetime constant (7 days)
src/server/admin-identity/lock-admin-memberships.ts — row-locks the workspace Admin memberships inside a transaction for the last-Admin check
src/server/admin-identity/revoke-member-agent-tokens.ts — revokes a member agent tokens and disconnects Score if its token is among them
src/server/admin-identity/assert-signed-in-person.ts — Renamed from assert-person.ts (assertSignedInPerson)
src/server/audit-log/audit-order-by.test.ts — Tests for auditOrderBy
src/server/audit-log/audit-order-by.ts — The order of an audit list: the chosen column, newest first for ties
src/server/audit-log/audit-sort-keys.ts — The audit tables' sortable column keys and the sort shape
src/server/audit-log/audit-select.ts — audit columns for list and export
src/server/audit-log/build-audit-csv.test.ts — CSV tests
src/server/audit-log/build-audit-csv.ts — audit rows to CSV, no before or after values
src/server/audit-log/code-where.ts — A search for "section" in the audit codes, also finding the stored "partial"
src/server/audit-log/build-audit-where.test.ts — where-builder tests (Singapore day bounds)
src/server/audit-log/build-audit-where.ts — audit filters to a Prisma where
src/server/audit-log/count-audit-stats.ts — counts since a moment: all, MCP, client links
src/server/audit-log/count-failed-sign-ins.ts — failed sign-ins since a moment (tested in `tests/integration/audit-log.test.ts`)
src/server/audit-log/escape-csv-cell.ts — quotes a CSV cell and neutralises spreadsheet formulas
src/server/audit-log/export-audit-log.ts — filtered rows for CSV, capped at 5,000, export audited
src/server/audit-log/get-audit-entry.ts — one audit entry with before and after
src/server/audit-log/list-audit-log.ts — paged, filtered audit list
src/server/audit-log/schemas.ts — zod schemas and types for audit filters
src/server/audit-log/singapore-day-start.ts — start of a Singapore calendar day
src/server/audit-log/singapore-month-start.ts — start of the current Singapore month
src/server/backups/assert-backup-writer.ts — refuses agents for backup writes
src/server/backups/backup-error-message.ts — user-safe backup failure message
src/server/backups/backup-row-filter.ts — rows left out of a model export: backup archives and saved signing progress
src/server/backups/backup-select.ts — backup columns the screens read
src/server/backups/backup-system-grants.ts — grants for the scheduled backup job
src/server/backups/count-model-rows.ts — counts a model's rows
src/server/backups/create-workspace-backup.ts — creates a workspace backup
src/server/backups/default-backup-name.ts — default backup name
src/server/backups/delete-workspace-backup.ts — deletes a backup and its file
src/server/backups/download-workspace-backup.ts — returns the file as a stream, after its BACKUP_DOWNLOADED audit entry
src/server/backups/fail-workspace-backup.ts — marks a backup failed
src/server/backups/find-workspace-backup.ts — finds one live backup in the workspace
src/server/backups/finish-workspace-backup.ts — records the stored file and marks the backup completed, together
src/server/backups/get-backup-schedule.ts — reads the backup schedule
src/server/backups/list-workspace-backups.ts — lists live backups
src/server/backups/model-delegate.ts — looks up a model delegate on a scoped client
src/server/backups/preview-workspace-restore.ts — compares a backup with current data
src/server/backups/prune-workspace-backups.ts — prunes only completed SCHEDULED backups
src/server/backups/read-model-rows.ts — reads a model's rows
src/server/backups/read-schema-migration.ts — newest applied migration name
src/server/backups/remove-backup-bytes.ts — removes a backup file's bytes
src/server/backups/restore-preview-types.ts — restore preview types
src/server/backups/run-due-backup-schedule.ts — runs a due schedule; a failed one is tried again an hour later
src/server/backups/backup-download.ts — opens a backup for download as a stream, with its audit entry
src/server/backups/backup-storage-key.ts — name and storage key of a backup file, from its row
src/server/backups/open-backup-file.ts — opens a backup's stored file, checked, with plain messages when it is missing or damaged
src/server/backups/read-backup-for-restore.ts — reads and checks an opened backup, or refuses it
src/server/backups/restore-open-backup.ts — the restore itself, on an opened backup under the import lock
src/server/backups/unusable-file-reason.ts — missing or damaged; any other error is thrown again
src/server/backups/write-backup-file.ts — streams a backup into storage by its own path, without the upload limit
src/server/backups/write-model-rows.ts — streams every model's rows into the archive
src/server/backups/write-stored-files.ts — streams every stored file into the archive; lists missing and damaged ones
src/server/backups/write-template-files.ts — the same for template and generated Word files
src/server/backups/write-workspace-archive.ts — rows, files, then the manifest
src/server/backups/save-backup-schedule.ts — saves the backup schedule
src/server/backups/schemas.ts — zod schemas for backup input
src/server/backups/redact-backup-rows.ts — blanks outbox message bodies and attachment lists and encrypted link-token copies in backup rows
src/server/backups/redact-backup-rows.test.ts — unit tests for redactBackupRows
src/server/connectors/ai-model-ids-of.ts — distinct AI model ids of a connector
src/server/connectors/assert-person-connector.ts — refuses changes by agents
src/server/connectors/assert-required-secrets.ts — field errors for missing required secrets
src/server/connectors/bearer-headers.ts — bearer header for API-key probes
src/server/connectors/connector-display-name.ts — the name shown for a connector (old SharePoint rows show as Microsoft 365), also used in audit text
src/server/connectors/connector-dto.ts — browser-safe connector and usage DTO types
src/server/connectors/connector-network.test.ts — every connection test against mocked network
src/server/connectors/connector-test-outcome.ts — type of a test result
src/server/connectors/connector-types.ts — connector types in display order
src/server/connectors/is-https-or-loopback.ts — An https address, or plain http only for this machine (localhost and 127.0.0.1), for development
src/server/connectors/list-connector-model-ids.ts — model ids set up for one connector
src/server/connectors/list-connector-usage.ts — usage log rows
src/server/connectors/count-connector-usage.ts — How many usage log rows there are
src/server/connectors/list-connectors.ts — lists redacted connectors
src/server/connectors/load-connector-row.ts — loads one connector in the workspace or reports not found
src/server/connectors/choose-enabled-connector.ts — chooseEnabledConnector(): the pure rule AI and Microsoft 365 features use: the default one, else the only enabled one
src/server/connectors/choose-enabled-connector.test.ts — Tests that rule
src/server/connectors/find-connector-in-use.ts — findConnectorInUse(): the enabled connector of a type that features use, and whether a default must be chosen
src/server/connectors/find-connector-in-use.test.ts — Tests that lookup with mocked rows
src/server/connectors/mailbox-of-config.ts — the shared mailbox address saved in a connector's settings, lower case
src/server/connectors/merge-and-secrets.test.ts — secret merge, required secrets, redaction
src/server/connectors/merge-connector-values.ts — keeps a saved secret when the submitted one is blank
src/server/connectors/pick-microsoft-365-connector.ts — the Microsoft 365 connector every feature uses for one workspace (chooseMicrosoft365Connector over its enabled ones)
src/server/connectors/choose-microsoft-365-connector.ts — chooseMicrosoft365Connector(): the pure rule every Microsoft 365 feature (and sign-in) uses: the default one, else the only one (delegates to chooseEnabledConnector)
src/server/connectors/probe-get.ts — one GET probe with timeout; host check first, redirects not followed
src/server/connectors/provider-labels.ts — group headings, default provider per type, provider display names
src/server/connectors/provider-schemas.test.ts — settings schemas and stored-shape round trips
src/server/connectors/provider-schemas.ts — zod settings schemas per connector type (stored shape)
src/server/connectors/read-connector-config.ts — decrypts saved settings, empty object when unreadable
src/server/connectors/record-connector-test.ts — stores the result, usage row and audit entry
src/server/connectors/redact-connector-config.ts — schema-driven split into visible values and secret-set flags
src/server/connectors/run-connector-test.ts — dispatches a test by connector type
src/server/connectors/schemas.ts — zod inputs for connector services
src/server/connectors/secret-keys.ts — secret fields per type, required secrets, messages
src/server/connectors/apply-sign-in-change.ts — applySignInChange(): a workspace's Microsoft 365 connectors as they will be after a save, switch on or off or make default (in memory only); used by assertSignInAfterChange
src/server/connectors/assert-sign-in-after-change.ts — assertSignInAfterChange(): before a Microsoft 365 connector is saved, switched on or off or made the default, works out this workspace's sign-in entry after the change (same rule as sign-in) and refuses one that differs in tenant or client ID from another workspace's
src/server/connectors/set-connector-default.ts — makes a connector the default of its type (checks the sign-in entry after the change first)
src/server/connectors/set-connector-enabled.ts — switches a connector on or off (switching on or off checks the sign-in entry after the change first)
src/server/connectors/test-acra-connection.ts — Reads the metadata of the data.gov.sg ACRA collection (x-api-key when a key is saved)
src/server/connectors/test-ai-connection.ts — tiny AI completion test
src/server/connectors/test-connector.ts — tests a saved connector
src/server/connectors/microsoft-365-refusal-text.ts — plain words for a failed Graph call (refused (403): ...)
src/server/connectors/microsoft-365-test-part.ts — what the test of one Microsoft 365 part found
src/server/connectors/microsoft-365-values-schema.ts — Microsoft 365 connector settings (stored type SHAREPOINT): app registration, optional site, shared mailbox, four switches, look-back, calendar name, clients folder
src/server/connectors/microsoft-365-values-schema.test.ts — Microsoft 365 settings: defaults, old settings, mailbox rule, ranges
src/server/connectors/secret-text.ts — a secret setting that defaults to blank
src/server/connectors/test-microsoft-365-calendar.ts — calendar test: lists the mailbox's calendars
src/server/connectors/test-microsoft-365-connection.ts — Microsoft 365 test: token, then each part set up, named in the message
src/server/connectors/test-microsoft-365-connection.test.ts — Microsoft 365 connection test against the fake Graph
src/server/connectors/test-microsoft-365-mailbox.ts — mailbox test: reads one inbox message id
src/server/connectors/test-microsoft-365-send.ts — Send a test email: one test mail from the shared mailbox to the signed-in person through sendViaGraph
src/server/connectors/mail-goes-through.ts — true when the next real mail of the workspace would go through Graph using this connector (the test email checks it)
src/server/connectors/test-microsoft-365-sharepoint.ts — SharePoint test: reads the site's library
src/server/connectors/test-microsoft-365-token.ts — token part of the Microsoft 365 test: always asks Microsoft for a new token and caches it
src/server/connectors/test-mas-rates-connection.ts — MAS endpoint test, no HTTP status in the message
src/server/connectors/test-screening-connection.ts — screening reachability test, no HTTP status in the message
src/server/connectors/test-smtp-connection.ts — SMTP verify and optional test message; resolves the host and connects to the IP with tls.servername
src/server/connectors/to-connector-dto.test.ts — DTO and usage DTO carry no secrets
src/server/connectors/to-connector-dto.ts — connector row to redacted DTO
src/server/connectors/to-usage-dto.ts — usage row to DTO
src/server/connectors/trimmed-text.ts — A trimmed string of at most max characters
src/server/connectors/upsert-connector.ts — creates or changes a connector, encrypted settings, audit; calls assertSecretReentered before merging; refuses Microsoft 365 sign-in on a non-https site, a tenant that is not a GUID, or a sign-in entry (after the save) whose tenant or client ID differs from another workspace's; deletes the saved mailbox-sync places when the shared mailbox changes (a running sync then stops); clears the sign-in mail cache; the first AI connector becomes the default
src/server/connectors/address-class.ts — types for address classes and allowed-host options
src/server/connectors/assert-allowed-host.ts — resolves a connector host and refuses disallowed addresses (SSRF guard for HTTP and SMTP)
src/server/connectors/assert-allowed-host.test.ts — unit tests for resolveAllowedHost and classifyAddress (IP literals only)
src/server/connectors/assert-sign-in-address.ts — assertSignInAddress(): sign-in can only be switched on when the site's address is https or localhost (plain-worded field error)
src/server/connectors/assert-sign-in-address.test.ts — tests for assertSignInAddress, including that the message names no setting
src/server/connectors/assert-sign-in-tenant.ts — assertSignInTenant(): sign-in saved on needs the tenant as a GUID (checked on save, not in the shared schema)
src/server/connectors/assert-sign-in-tenant.test.ts — tests for assertSignInTenant
src/server/connectors/is-tenant-guid.ts — isTenantGuid(): whether a tenant ID is a GUID
src/server/connectors/assert-secret-reentered.ts — refuses a blank secret when the destination changed and a secret was saved
src/server/connectors/assert-secret-reentered.test.ts — tests for assertSecretReentered
src/server/connectors/classify-address.ts — sorts one IP address into its address class
src/server/connectors/classify-ipv4.ts — address class of an IPv4 address
src/server/connectors/classify-ipv6.ts — address class of an IPv6 address, including embedded IPv4
src/server/connectors/comparable-setting.ts — normal form of one destination setting for comparison
src/server/connectors/connector-field-error.ts — ValidationError tied to one form field
src/server/connectors/connector-ssrf.test.ts — host refusal, no redirects, no status echo, SMTP pinned IP
src/server/connectors/destination-keys.ts — settings that name a connector destination, and destinationChanged
src/server/connectors/destination-keys.test.ts — unit tests for destinationChanged
src/server/connectors/ipv6-groups.ts — the eight 16-bit groups of an IPv6 address, or null
src/server/connectors/is-production-env.ts — true when NODE_ENV is production
src/server/connectors/lookup-all-addresses.ts — DNS lookup of every address of a host name
src/server/connectors/origin-of.ts — origin of a URL, or the text itself when it is not one
src/server/connectors/parse-ipv4.ts — splits an IPv4 address into numeric octets
src/server/connectors/refusal-for.ts — refusal message for an address under the connector kind and environment, or null
src/server/connectors/refused-message.ts — address class labels and the refusal sentence
src/server/connectors/setting-text.ts — a setting as trimmed text
src/server/home/closed-task-statuses.ts — task statuses that are finished
src/server/home/day-key-difference.test.ts — unit test for day differences
src/server/home/day-key-difference.ts — whole days between two day keys
src/server/home/empty-section.ts — empty SectionResult
src/server/home/fold-form-c-items.ts — folds several Form C deadlines of the week into one "Form C · N clients" row
src/server/home/greeting-for-hour.test.ts — unit test for greetings
src/server/home/greeting-for-hour.ts — Good morning/afternoon/evening by Singapore hour
src/server/home/group-items-by-day.test.ts — unit tests for day grouping
src/server/home/group-items-by-day.ts — groups rows by day, earliest first
src/server/home/home-clock.ts — builds today, today's key and this week's range from now
src/server/home/home-item.ts — HomeItem, HomeSource, HomeTone and SectionResult types
src/server/home/home-limits.ts — rows per source (3) and rows for the week (10)
src/server/home/home-subtitle.test.ts — unit tests for the subtitle
src/server/home/home-subtitle.ts — the line under the greeting
src/server/home/instant-day-key.ts — Singapore day key of an instant
src/server/home/is-score-connected.ts — whether Score is connected, wrapped in React cache()
src/server/home/late-text.ts — "N days late" wording
src/server/home/list-due-this-week.ts — this week's deadlines and tasks, grouped by day
src/server/home/list-need-a-fix.ts — Need a fix from shared sources plus failures, leaving out the Start here item
src/server/home/load-attention-envelope-items.ts — envelopes needing attention as Home items
src/server/home/load-coverage-items.ts — reads open billing coverage issues once: all items plus the blocking ones
src/server/home/load-duplicate-charge-items.ts — duplicated billing charges as one Need a fix row linking to Money, Billing
src/server/home/load-failed-batch-items.ts — failed document generation batches (Need a fix)
src/server/home/load-failed-connector-items.ts — enabled connectors whose last test failed (Need a fix)
src/server/home/load-failed-envelope-items.ts — envelopes whose signed copy failed (Need a fix)
src/server/home/load-failed-extraction-items.ts — vault documents whose extraction failed (Need a fix)
src/server/home/readable-file-title.ts — readableFileTitle(): a file saved under a bare ID reads "Unnamed file" in a list
src/server/home/readable-file-title.test.ts — Tests for readableFileTitle
src/server/home/load-home-data.ts — orchestrates the shared Home loading
src/server/home/load-overdue-deadline-items.ts — overdue open deadlines (Start here), each with its next step and a link that opens it in the overdue list
src/server/home/load-overdue-request-items.ts — overdue document requests as Home items
src/server/home/load-overdue-task-items.test.ts — Tests the overdue task row's date-first line
src/server/home/load-overdue-task-items.ts — my tasks due today or earlier (Start here), with a date-first line
src/server/home/task-row-context.test.ts — Tests the task row's second line
src/server/home/task-row-context.ts — second line of an overdue task row: Was due date · short company name
src/server/home/load-pending-proposals.ts — proposals waiting for approval (Start here and For approval)
src/server/home/load-week-deadline-items.ts — deadlines due this week, for my companies or all
src/server/home/deadline-item-filing.test.ts — Tests that Home deadline rows carry their filing and keep the company-first title
src/server/home/load-week-task-items.ts — my open tasks due this week
src/server/home/my-company-ids.ts — companies assigned to the user, or null for no limit
src/server/home/pick-start-here.ts — The single most urgent candidate, or null when there is none
src/server/home/proposal-source-label.ts — label for a proposal's source
src/server/home/rank-start-here.test.ts — unit tests for ranking and pick
src/server/home/rank-start-here.ts — pure ranking for Start here (source order, then oldest day)
src/server/home/soft-section.ts — runs one source; logs non-permission failures and returns empty
src/server/home/start-here-priority.ts — Most urgent first: overdue deadlines, then overdue tasks, then envelopes, approvals, billing gaps and requests
src/server/home/to-coverage-item.ts — coverage issue row to a Home item
src/server/home/load-home-sources.ts — loads the shared Home sources once per page load
src/server/home/build-start-here.ts — picks the Start here item from the shared sources
src/server/home/describe-draft.ts — Start here draft: title, short summary and whether this person can approve it as a whole
src/server/home/describe-draft.test.ts — Tests that all rows show when the draft can be approved on Home
src/server/home/load-score-jobs-soft.ts — the Score jobs the Home strip chooses from; empty for agents and on a failed read
src/server/home/load-score-work.ts — two batched reads of open Score jobs and pending agent drafts for the Home rows
src/server/home/load-start-here-score.ts — Start here Score state (offer, working, draft or manual) from real data; no offer for a deadline whose next step is not filing
src/server/home/find-older-score-job.ts — The last job Score was given for a record, when it is older than 24 hours
src/server/home/is-past-job-hours.ts — Whether a job is too old to count as open without a word from Score
src/server/home/match-score-work.test.ts — unit test for matching a row to its Score job and draft
src/server/home/match-score-work.ts — matches one Home row to its open Score job and pending agent draft
src/server/home/read-manual-choice.ts — whether this person chose Do it myself for a Home item
src/server/home/relates-to-proposal.ts — whether an agent proposal is about the record a Home row shows
src/server/home/schemas.ts — zod schema for the Home item key
src/server/home/score-target-of-item.test.ts — unit test for the Score hand-over a Home row maps to
src/server/home/score-target-of-item.ts — the Score trigger kind, resource and record id for a Home row, or null
src/server/home/score-work-types.ts — Score link, proposal and work facts read by Home, and the 24 hour open window
src/server/home/set-manual-choice.ts — remembers Do it myself for this person and Home item
src/server/home/start-here-state.test.ts — unit test for the Start here state choice
src/server/home/start-here-state.ts — pure choice of the Start here box: manual, draft, working or offer
src/server/home/strip-id-prefix.ts — the record id inside a Home row id
src/server/home/tag-score-items.ts — marks Home rows with a pending draft, and gives the others their open Score job
src/server/home/changes-carry-id.ts — Whether a proposal's changes name a record: one of its own ids (id
src/server/home/read-score-proposals.test.ts — Tests for readProposals
src/server/home/read-score-proposals.ts — Agent proposals for Home matching, newest first
src/server/mcp/assert-mcp-person.ts — refuses agents for MCP changes
src/server/mcp/connect-score.ts — single locked transaction for token plus Score connection
src/server/mcp/create-agent-token.ts — creates an agent token
src/server/mcp/disconnect-score.ts — disconnects Score and revokes its token
src/server/mcp/enabled-tool-names.ts — names of switched-on tools
src/server/mcp/client-act-tools-on.ts — the switched-on act tools that reach a client
src/server/mcp/get-score-connection.ts — Score connection for the page
src/server/mcp/insert-agent-token.ts — wrapper that runs insertAgentTokenIn in its own transaction
src/server/mcp/list-agent-tokens.ts — lists agent tokens without hashes
src/server/mcp/list-tool-settings.ts — lists tools with their switches
src/server/mcp/read-tool-overrides.ts — saved switches by tool name
src/server/mcp/revoke-agent-token.ts — revokes a token
src/server/mcp/schemas.ts — zod schemas for MCP input
src/server/mcp/score-token-name.ts — name of the Score token
src/server/mcp/set-tool-enabled.ts — turns a tool on or off
src/server/mcp/insert-agent-token-in.ts — inserts an agent token and its audit entry inside the caller transaction
src/server/recycle-bin/detach-automations-from-form.ts — pauses and unlinks the automations that name a form about to be purged
src/server/recycle-bin/deleted-item.ts — DeletedItem type, with an optional detail line
src/server/recycle-bin/deleted-kinds.ts — bin kinds, labels and permission resource per kind
src/server/recycle-bin/deleted-loaders.ts — loader for each kind
src/server/recycle-bin/generated-bin-detail.ts — company, template and version, status and created date of a deleted generated document
src/server/recycle-bin/generated-bin-detail.test.ts — Tests for it
src/server/recycle-bin/is-foreign-key-error.ts — detects a P2003 foreign-key failure
src/server/recycle-bin/list-deleted-items.ts — bin list the person may see, with counts and who deleted each record
src/server/recycle-bin/count-deleted-kind.ts — How many records of one kind are in the bin
src/server/recycle-bin/load-deleted-by.ts — Who deleted each record, from the newest audit entry that says so (generated documents: in-app and imported)
src/server/recycle-bin/load-deleted-companies.ts — deleted companies for the bin
src/server/recycle-bin/load-deleted-contacts.ts — deleted contacts for the bin, merged ones excluded
src/server/recycle-bin/load-deleted-forms.ts — deleted forms for the bin
src/server/recycle-bin/load-deleted-order.test.ts — Tests every loader of the bin orders by deletion time, then id
src/server/recycle-bin/load-deleted-generated.ts — deleted generated documents for the bin, with their detail line
src/server/recycle-bin/load-deleted-partials.ts — deleted sections for the bin
src/server/recycle-bin/load-deleted-templates.ts — deleted or archived templates for the bin
src/server/recycle-bin/load-deleted-vault.ts — deleted vault documents for the bin
src/server/recycle-bin/purge-deleted-before.ts — runs the four guarded purges for a cutoff
src/server/recycle-bin/purge-document-templates.ts — hard-deletes old unused templates
src/server/recycle-bin/purge-forms.ts — hard-deletes old forms with no submissions or uploads
src/server/recycle-bin/purge-generated-documents.ts — hard-deletes old unreferenced generated documents, with their versions and all their files
src/server/recycle-bin/purge-template-partials.ts — Hard-deletes old unused sections; one that a template in the recycle bin or a started batch prints stays
src/server/recycle-bin/restore-contact.ts — restores a deleted, non-merged contact
src/server/recycle-bin/restore-deleted-item.ts — restore dispatcher for the bin
src/server/recycle-bin/restore-form.ts — restores a deleted form, refusing a name another form has
src/server/recycle-bin/restore-generated-document.ts — restores a deleted generated document
src/server/recycle-bin/restore-partial.ts — Restores a section with the sections it prints
src/server/recycle-bin/restore-template.ts — Restores a template, on or off as it was, with the sections it prints
src/server/recycle-bin/restore-printed-sections.ts — Brings back the sections that restored templates and sections print, and names what could not come back
src/server/recycle-bin/started-batch-sections.ts — The sections that documents of started batches still have to print
src/server/recycle-bin/schemas.ts — zod schemas for bin input
src/server/recycle-bin/try-purge.ts — runs one purge; a foreign-key failure counts as skipped
src/server/workspace-settings/detect-logo-type.ts — PNG or JPEG check from the bytes, 2 MB limit
src/server/workspace-settings/get-workspace-settings.ts — name, logo file id and time zone for the settings page
src/server/workspace-settings/read-workspace-logo.ts — logo bytes for the preview
src/server/workspace-settings/remove-workspace-logo.ts — clears the logo, audited
src/server/workspace-settings/require-person-actor.ts — refuses agents, client links and system work
src/server/workspace-settings/save-workspace-logo.ts — stores a logo and points the letterhead at it, audited
src/server/workspace-settings/schemas.ts — zod schemas for the workspace name, the always-CC list and one Always CC change
src/server/workspace-settings/set-esigning-cc-email.test.ts — Tests adding, removing, the ten-address limit and the permission
src/server/workspace-settings/set-esigning-cc-email.ts — Adds or removes one Always CC address, with the permission and limits of the list and its audit entry
src/server/workspace-settings/timezone.ts — fixed Asia/Singapore time zone
src/server/workspace-settings/update-workspace-firm.ts — Saves the firm address and UEN
src/server/workspace-settings/update-workspace-name.ts — renames the workspace (firm name), audited

## src/server/intake/appliers
src/server/intake/appliers/add-service-applier.ts — applier for agent add-service proposals
src/server/intake/appliers/apply-add-service.ts — adds a service and generates its cycles as the approver, with a done-marker so a re-apply only finishes the cycles
src/server/intake/appliers/apply-new-company.ts — creates a company as the approver from accepted newCompany. fields, rechecking the UEN and name, then files the BizFile under it
src/server/intake/appliers/link-bizfile-to-new-company.ts — After a new company is created from a BizFile, points the proposal and the vault document at it; never throws
src/server/intake/appliers/apply-send-envelope.ts — sends an approved draft envelope as the approver, refusing a changed draft; done-marker stops a double send
src/server/intake/appliers/build-new-company-input.test.ts — Tests for build-new-company-input
src/server/intake/appliers/build-new-company-input.ts — builds the createCompany input from accepted newCompany. fields only; no party keys
src/server/intake/appliers/document-request-applier.ts — applier: accepting an agent document-request proposal creates and sends the request, as the approver, to the listed recipients only
src/server/intake/appliers/new-company-applier.ts — applier for agent new-company proposals
src/server/intake/appliers/onboarding-field-keys.ts — field keys and audit actions of the new company, add service and send envelope proposals
src/server/intake/appliers/send-envelope-applier.ts — applier for agent send-envelope proposals
src/server/intake/appliers/task-applier.ts — applier: approving an agent task proposal creates the task as the approving person
src/server/intake/appliers/to-create-task-input.test.ts — tests for the task proposal to createTask input conversion
src/server/intake/appliers/to-create-task-input.ts — turns a task proposal's stored changes back into createTask input
src/server/intake/appliers/to-document-request-input.ts — builds createAndSendDocumentRequest input from an agent proposal (recipients: only those listed in the accepted recipients field, rechecked at apply)

## src/server/mcp
src/server/mcp/assert-live-company.ts — checks a company exists and is not deleted
src/server/mcp/build-mcp-server.ts — creates the per-request MCP server with the given tools
src/server/mcp/define-mcp-tool.ts — builds a tool from its catalogue entry and zod shape
src/server/mcp/error-message-for-agent.ts — the message an agent may see for a failed call
src/server/mcp/find-pending-agent-proposal.ts — The id of a pending agent proposal with the same dedupeKey, or null
src/server/mcp/handle-mcp-request.ts — gates (surface, socket, token, rate), then builds and runs a stateless MCP server
src/server/mcp/json-rpc-error-response.ts — JSON error response for refusals before MCP runs
src/server/mcp/mcp-tool-types.ts — type of a runnable MCP tool
src/server/mcp/plain-not-found-response.ts — 404 answer on the public surface
src/server/mcp/propose.ts — agent proposal with ProposalFields and audit, for writes that refuse agents
src/server/mcp/run-mcp-tool.ts — call-time switch and scope check, runs the tool (act tools with agentAct and a receipt), audits the call
src/server/mcp/tool-error-result.ts — failed tool result
src/server/mcp/tool-text-result.ts — successful tool result as sanitised JSON text
src/server/mcp/write-mcp-call-audit.ts — audit row for each MCP tool call

## src/server/mcp/auth
src/server/mcp/auth/agent-auth-result.ts — type of the authentication result
src/server/mcp/auth/agent-refusal.ts — builds a refused auth result
src/server/mcp/auth/authenticate-agent.ts — bearer token to agent ctx (creator's membership, status checks, lastUsedAt)
src/server/mcp/auth/consume-token-rate.ts — per-token call allowance (120 a minute)
src/server/mcp/auth/is-loopback-address.ts — loopback IPv4, IPv6 and mapped checks
src/server/mcp/auth/effective-scopes.ts — scopes for a request: the Score connection token follows the switches, others keep theirs
src/server/mcp/auth/is-socket-allowed.test.ts — tests for the socket rule
src/server/mcp/auth/is-socket-allowed.ts — loopback-only rule unless LAN is allowed
src/server/mcp/auth/parse-bearer-token.test.ts — tests for the bearer parser
src/server/mcp/auth/parse-bearer-token.ts — reads the agent token from an Authorization header
src/server/mcp/auth/resolve-agent-token.ts — the one sanctioned raw AgentToken lookup by hash
src/server/mcp/auth/touch-last-used.ts — sets lastUsedAt at most once a minute

## src/server/mcp/output
src/server/mcp/output/mask-tail.ts — masks a value to its last four characters
src/server/mcp/output/sanitize-output.test.ts — tests for output sanitising
src/server/mcp/output/sanitize-output.ts — strips secret columns, masks ID-like values, plain JSON
src/server/mcp/output/summarise-variant-fees.ts — One readable line per default fee of a service variant, for the approver
src/server/mcp/output/to-agent-catalogue.ts — The service catalogue an agent may read: active variants with fees and whether the company has them
src/server/mcp/output/to-agent-envelope.ts — What an agent may see of an envelope: status, signers and their progress, document names and the history, where mail that was not emailed, or a link only given to staff, is never named as sent
src/server/mcp/output/to-agent-envelope.test.ts — Tests that unsent mail never reads as sent and that addresses and stored errors stay out
src/server/mcp/output/to-agent-template.ts — What an agent may see of a template: name and needed answers, ID-number keys marked personOnly

## src/server/mcp/report
src/server/mcp/report/write-report-note.ts — "Via Score" report-back note written as an audit row on the record

## src/server/mcp/tools
src/server/mcp/tools/add-intake-note.ts — tool: add a
src/server/mcp/tools/add-service-proposal.ts — MCP tool add_service_proposal: proposes adding a service to a company
src/server/mcp/tools/add-task-comment.ts — tool: add a
src/server/mcp/tools/create-company-proposal.ts — MCP tool create_company_proposal: proposes a new company, prefilled from the local ACRA mirror
src/server/mcp/tools/create-task-proposal.ts — tool: propose a task
src/server/mcp/tools/generate-document.ts — MCP act tool generate_document: makes a draft from a template for a company, never finalised or sent
src/server/mcp/tools/get-company.ts — tool: read one company
src/server/mcp/tools/get-document.ts — MCP tool get_document: one vault document's safe details (never the file, page text or extracted data)
src/server/mcp/tools/get-task.ts — tool: read one task
src/server/mcp/tools/list-client-services.ts — tool: list a company's services
src/server/mcp/tools/list-contacts.ts — tool: list contacts (ID numbers masked)
src/server/mcp/tools/list-deadlines.ts — tool: list deadlines
src/server/mcp/tools/list-documents.ts — tool: list vault documents
src/server/mcp/tools/list-intake-items.ts — tool: list pending intake items, a page of at most 200
src/server/mcp/tools/list-intake-items.test.ts — Tests that the intake tool reads one page of at most 200 by default
src/server/mcp/tools/list-service-catalogue.ts — MCP tool list_service_catalogue: active service variants with fees
src/server/mcp/tools/list-tasks.ts — tool: list tasks
src/server/mcp/tools/list-templates.ts — MCP tool list_templates: active templates with the answers each needs
src/server/mcp/tools/log-communication-proposal.ts — tool: propose a logged communication
src/server/mcp/tools/post-score-reply.ts — tool: post Score's answer to an Ask Score question (stores answer, audits without the text)
src/server/mcp/tools/post-task-report.ts — tool: post a task outcome report
src/server/mcp/tools/prepare-envelope.ts — MCP act tool prepare_envelope: starts a draft e-signing envelope, never sends it
src/server/mcp/tools/registry.ts — list of every MCP tool
src/server/mcp/tools/request-documents-proposal.ts — tool: propose a document request, listing the primary contacts as recipients
src/server/mcp/tools/search-companies.ts — tool: search companies
src/server/mcp/tools/get-deadline.ts — MCP read tool: one deadline with its status and dates
src/server/mcp/tools/get-envelope.ts — MCP read tool: one e-signing envelope through the agent-safe view
src/server/mcp/tools/list-billing-occurrences.ts — MCP read tool: billing occurrences (at most 100 rows)
src/server/mcp/tools/list-envelopes.ts — Envelope rows (title, status, company, counts); no links, emails or documents
src/server/mcp/tools/list-form-responses.ts — Who answered, when and the review status
src/server/mcp/tools/list-forms.ts — MCP read tool: forms with their status
src/server/intake/appliers/list-primary-request-contacts.ts — The company's primary contacts with an email, named as recipients in a document-request proposal.
src/server/intake/appliers/read-request-recipients.ts — Reads the contact ids and emails from a proposal's recipients field.
src/server/intake/format-list-entry.ts — Text for one entry of a list value in the intake review.
src/server/mcp/tools/send-envelope-proposal.ts — Proposes sending a ready draft for a person to approve, naming signers and any text that cannot be printed
src/server/mcp/tools/send-envelope-proposal.test.ts — Tests that the send proposal shows the print warnings without email addresses
src/server/score/app-link.ts — Absolute Oakportal link from APP_URL.
src/server/score/ask-score.ts — Saves a question, sends it through the ASK_SCORE trigger and waits for the call (the window saves first and sends after its reply)
src/server/score/assert-score-person.ts — Refuses agents and system work.
src/server/score/assert-trigger-address-allowed.ts — Host rule for a trigger address written as an IP at save time (LAN only when its https origin is listed).
src/server/score/build-ask-payload.ts — Body for an Ask Score question (company name, never an id; recordId is the question's own id).
src/server/score/build-ask-score-csv.ts — The person's questions as RFC 4180 CSV (every field quoted, CRLF, formula-safe cells)
src/server/score/build-ask-score-history-where.ts — Where clause for the person's own Ask Score questions, hidden included, with optional question or answer search
src/server/score/build-ask-score-markdown.ts — The person's questions as one Markdown file (heading per question, answer verbatim)
src/server/score/clear-ask-score.ts — Clear in the Ask Score window: sets hiddenAt on the person's own shown questions and audits the count
src/server/score/export-ask-score-history.ts — The person's own questions for a download, newest first, capped at 5000
src/server/score/build-hand-payload.ts — Dispatches to the payload builder for each kind.
src/server/score/call-score-trigger.ts — Decrypts the secret, calls the trigger and records the outcome.
src/server/score/ask-score-failure-reason.ts — A short plain-English reason a send failed, and its code for the audit trail
src/server/score/audit-ask-score-delivery.ts — One audit row for each send of a question: sent with job or queue id, or failed with the reason code
src/server/score/claim-ask-score-send.ts — Takes a failed question for a new send only if its row is unchanged and unanswered, so two Retry clicks cannot both pass
src/server/score/deliver-ask-score.ts — Sends a saved Ask Score question within 30 s, records sent, queued or failed (with a reason) on its row and audits it, a retry too
src/server/score/mark-ask-score-delivery.ts — Updates where a question is on its way to Score (sending, failed, or taken) on its row
src/server/score/prepare-ask-score.ts — Checks and saves an Ask Score question (marked sending, or reusing a failed row on Retry) before anything is sent
src/server/score/with-score-deadline.ts — Waits for a call to Score for at most a set time, then fails with a timeout
src/server/score/with-score-deadline.test.ts — Test: answers in time, never answers, fails first
src/server/score/automation-webhook-id.test.ts — Property test: the same step gives the same webhook id and link id whatever the clock.
src/server/score/automation-webhook-id.ts — The webhook id of one automation step's call to Score.
src/server/score/hand-automation-to-score.ts — Sends one record to Score for an automation step.
src/server/score/payloads/build-automation-intake-payload.ts — Intake item payload for automations, read without the intake apply code.
src/server/score/payloads/build-automation-payload.ts — The payload of each record an automation can hand over.
src/server/score/record-automation-score-link.ts — Writes a step's Score job link and audit row once.
src/server/score/can-hand-to-score.ts — Whether the hand-to-Score button shows: person, trigger on, can read the records.
src/server/score/hand-to-score.ts — Hands one record to Score.
src/server/score/list-ask-score-history.ts — One page (25) of the person's own Ask Score questions, hidden included, newest first, with search
src/server/score/list-ask-score-turns.ts — The person's own latest 20 not-hidden Ask Score questions with their answers, oldest first
src/server/score/list-score-jobs.ts — Latest job links for a record or for Ask Score.
src/server/score/list-score-triggers.ts — One redacted row per trigger kind.
src/server/score/load-score-base-url.ts — Address of the connected Score team for the Ask Score link.
src/server/score/load-score-trigger.ts — Loads an enabled trigger or refuses.
src/server/score/payloads/build-company-payload.ts — Company summary payload.
src/server/score/payloads/build-declined-payload.ts — Declined envelope payload.
src/server/score/payloads/build-declined-payload.test.ts — Tests that the declined payload names the envelope by its masked display title
src/server/score/payloads/build-intake-payload.ts — Intake item payload.
src/server/score/payloads/build-overdue-payload.ts — Overdue deadlines payload.
src/server/score/payloads/build-pipeline-payload.ts — Pipeline task payload.
src/server/score/payloads/build-vault-document-payload.ts — Score payload for one vault document: name, category and company only
src/server/score/record-score-handoff.ts — Writes the job link (with a pre-made id when given) and audit row in one transaction.
src/server/score/record-trigger-status.ts — Records last call time and status on a trigger.
src/server/score/resource-for-kind.ts — The permission resource for each trigger kind.
src/server/score/save-score-trigger.ts — Admin save of a trigger with the secret re-entry rule.
src/server/score/share-work-trigger.ts — Admin "Use for all work kinds": copies one work row's address and secret to the other work rows on the server.
src/server/score/schemas.ts — Zod schemas for Score inputs.
src/server/score/score-call-error.ts — Error for a refused or failed Score call.
src/server/score/score-trigger-view.ts — The redacted trigger view type.
src/server/score/to-trigger-view.ts — Drops the secret to make the trigger view.
src/server/forms/build-response-pdf-html.ts — Plain print-ready HTML of one form response, every value escaped
src/server/forms/build-response-pdf-html.test.ts — tests for build response pdf html
src/server/forms/render-response-pdf.ts — A PDF of one response (answers masked, attachment names) via htmlToPdf; forms read applies
src/server/forms/entry-list-text.ts — A list kept one slot per entry as text: ID numbers as their mask only, choices per entry and one answer per entry as numbered lines (blank entries left out).
src/server/forms/response-answer-text.ts — One stored answer as plain text (files as a count, ID numbers as their mask, a drawn signature as "Drawn signature", a time with its zone, a list of rows, a list of lists of rows (one per entry) or of choices per entry as one numbered line each)
src/server/forms/nested-rows-text.ts — A list of lists of rows (shareholders or officers of each entry) as one numbered line per entry, its rows joined with "; "
src/server/forms/read-submission-upload.ts — Bytes of one file sent with a response, checked against form and response, forms read
src/server/forms/compute-dropoff.ts — Per question: how many people reached it (submissions plus drafts that got there) and how many drafts stopped there
src/server/forms/compute-dropoff.test.ts — tests for compute dropoff
src/server/forms/is-answered.ts — True when a stored draft answer holds something (an ID number object counts)
src/server/forms/get-form-dropoff.ts — Where people stop: per-question drop-off from the saved drafts still kept, plus submitted count
src/server/forms/match-choice.test.ts — Tests for matchChoice and for reading answers against the form's choices
src/server/forms/match-choice.ts — Finds the form's own choice wording for a stored answer or code
src/server/forms/response-answer-text.test.ts — Tests for responseAnswerText
src/server/generation/rename-generated-document.ts — Renames a generated document (generation update, audited)
src/server/generation/archive-generated-document.ts — Archives a draft or finalised document and remembers its earlier status in metadata
src/server/generation/unarchive-generated-document.ts — Restores an archived document to the status it had before
src/server/generation/list-document-envelopes.ts — The envelopes a generated document is in, with every document in each
src/server/generation/status-before-archive.test.ts — Tests for statusBeforeArchive
src/server/generation/status-before-archive.ts — The status an archived document had
tests/integration/clients-mockup-services.test.ts — integration tests for the new services and officer search
tests/integration/contact-merge-summaries.test.ts — integration tests for the merge comparison records
tests/integration/forms-draft-email-rate.test.ts — Tests: draft email rate limit
tests/integration/forms-draft-email.test.ts — Tests: emailing a saved-draft link, keeping the page
tests/integration/forms-merge-wiring.test.ts — Integration test: an entry add or a file removal on a later page keeps the earlier pages, the page parameter and the step limit; an always-today date is today in every entry
tests/integration/forms-name-check-hold.test.ts — Company names are checked before a person goes on (real posts)
tests/integration/forms-intrev-fixes.test.ts — Integration test: removing a person moves another page's person choice, Continue stops on entry errors and cleared IDs, hidden defaults plan pages, always-today dates at submit, remove-file stamp check, the ten-file limit
tests/integration/forms-intrev2-fixes.test.ts — Integration test: the same Remove posted twice moves another page's person choice once, an optional ID asked again may be left blank, an entry added after a save is sent with the read-only default
tests/integration/forms-intrev3-fixes.test.ts — Integration test: a read-only default kept for added entries (Continue and Save), an ID-number dropdown stores new-person:N (same page and another), dropped IDs stop Continue once, a double Remove keeps read-only answers aligned, the page of a failed post, the entries route file limit
tests/integration/forms-id-shifting-property.test.ts — Property test: random Add, Remove, Save and out-of-date posts over a section with ID numbers never attach a person's saved ID number to another person
tests/integration/forms-draft-lifetime.test.ts — Tests: draft lifetime from settings.drafts
tests/integration/forms-draft-staff.test.ts — Tests: extending a draft
tests/integration/forms-public-content.test.ts — Tests: public question content from stored shapes
tests/integration/forms-public-limits.test.ts — Tests: public text limits
tests/integration/forms-resolve-ai-warning.test.ts — Tests: resolving an AI warning
tests/integration/forms-respondent-name.test.ts — Chosen questions name responses and drafts (real database)
tests/integration/forms-respondent-refill-race.test.ts — Renaming while a draft is submitted, or when a write fails
tests/integration/forms-respondent-refill.test.ts — Saving the name questions renames stored responses and drafts
tests/integration/generated-documents-manage.test.ts — tests for rename, archive, unarchive and the document's envelope list
tests/integration/mcp-read-tools.test.ts — Tests for MCP read tools for e-signing, forms, billing and deadlines
tests/integration/password-history.test.ts — Integration tests for password reuse refusal and history trimming
tests/integration/peek-reset-email.test.ts — Live, unknown, used and expired links
tests/integration/preview-as-client.test.ts — Tests for preview as client writes nothing
tests/integration/score-vault-document.test.ts — Integration tests for the Score vault-document trigger payload
tests/integration/score-shared-trigger.test.ts — DB-backed tests for one Score trigger shared by the work kinds (copy, audit without secret, Ask Score untouched, refusals).
tests/integration/service-owner.test.ts — Tests for getServiceOwner
tests/integration/vault-financial-applier.test.ts — Tests for approving an agent's financial proposals
tests/integration/vault-financial-extract.test.ts — Tests for financial extraction
tests/integration/vault-financial-review.test.ts — Tests for financial review
tests/integration/vault-financial-upload.test.ts — Tests for financial upload options
tests/integration/companies-bulk.test.ts — integration test for the bulk owner, stage and archive services
tests/integration/services-sorted-pages.test.ts — Integration: a Services column sort holds across pages (page 2 continues page 1)
tests/integration/services-roster.test.ts — Integration: the Services roster loads (regression for the signals crash)
tests/integration/services-next-deadline-linked.test.ts — Integration: Services next deadline reads owned, delivered and company-level deadlines (enabled rules of running services only), and the drawer fallback

## src/server/profile
src/server/profile/schemas.ts — zod schemas for saving and removing a signature specimen
src/server/profile/own-user-id.ts — returns the signed-in person's id and refuses agents and system work
src/server/profile/specimen-field.ts — the SignatureSpecimen column that holds each specimen kind
src/server/profile/save-signature-specimen.ts — saves the person's own signature or initials PNG, replacing the old one, with audit
src/server/profile/remove-signature-specimen.ts — removes the person's own saved signature or initials, with audit
src/server/profile/get-signature-specimen.ts — the person's saved signature and initials as PNG data URLs
src/server/profile/read-specimen-image.ts — reads one stored specimen file as a PNG data URL
src/server/profile/discard-specimen-file.ts — deletes a replaced or removed specimen file row and bytes

## src/server/sharepoint/picker
src/server/sharepoint/picker/search-picker-folder.ts — searches PDFs in a picker folder and below (first 200 matches), returning only what is proved inside it

## src/server/shell
src/server/shell/notification-cap.ts — caps for the bell: ten in all, five per source
src/server/shell/list-notifications.ts — the bell's items: intake inbox count, filings overdue, declined envelopes, at most ten
src/server/shell/pending-approval-notices.ts — one line when intake items await approval and the person may approve
src/server/shell/overdue-deadline-notices.ts — one "N filings overdue" line opening the deadlines list filtered to the overdue ones
src/server/shell/declined-envelope-notices.ts — envelopes declined in the last 14 days
src/server/shell/update-notices.ts — Bell source: "Oakportal X is available" for people who may change workspace settings, while the newest known release is newer than this build
src/server/shell/join-detail.ts — Joins the parts of a search result second line
src/server/shell/none-without-permission.ts — Runs a list loader and answers an empty list when the person may not read it
src/server/shell/search-palette.ts — Clients, people, documents, forms and open deadlines matching the typed text for the search palette, through the list services
src/server/shell/overdue-deadline-notices.test.ts — Test: the overdue bell line and its link to the overdue filter

## src/server/companies
src/server/companies/list-recent-companies.ts — the sidebar picker's eight most recently updated companies plus the picked one
src/server/intake/appliers/read-accepted-text.ts — Text of one accepted proposal field, or null
src/server/intake/appliers/read-change-value.ts — Reads one key from a proposal's stored changes
src/server/intake/appliers/read-request-recipients.test.ts — Tests for reading recipient contact ids
src/server/intake/appliers/same-email.ts — Whether two email addresses are the same address
src/server/intake/appliers/to-vault-financial-call.test.ts — Tests for toVaultFinancialCall
src/server/intake/appliers/to-vault-financial-call.ts — An agent's financial proposal keeps its call in changes: { op: "financialUpdate", documentId
src/server/intake/appliers/vault-financial-applier.ts — An agent's financial proposal on a vault document: approving it saves the corrected details
src/server/intake/show-recipient-fields.ts — Resolves recipient names and emails for viewers with contacts:read, otherwise a count
src/server/mcp/auth/sign-socket-ip.ts — HMAC signature of the socket address set by server.mjs
src/server/mcp/auth/socket-headers.ts — Names of the socket address and signature headers
src/server/mcp/auth/trusted-socket-ip.ts — Socket address only when its signature is valid
src/server/mcp/auth/trusted-socket-ip.test.ts — Tests for the signed socket address
src/server/mcp/inspect-mcp-body.ts — Classifies an MCP POST body as batch, tool call or other
src/server/score/readable-job-resources.ts — The Score job resources a person may read
src/server/score/build-ask-payload.test.ts — Tests for the Ask Score payload's answer-style line
src/server/score/build-ask-score-csv.test.ts — Tests for the Ask Score CSV: plain headers, Singapore-time dates, plain-text answers
src/server/score/build-ask-score-markdown.test.ts — Tests for the Ask Score Markdown export (filtered line)

## Walkthrough polish: company parties in one transaction
src/server/companies/write-charge-row.ts — Writes one charge inside the caller's transaction
src/server/companies/write-officer-row.ts — Writes one officer inside the caller's transaction
src/server/companies/write-shareholder-row.ts — Writes one shareholding inside the caller's transaction
src/server/companies/bulk-archive-companies.ts — archives many companies (needs delete permission)
src/server/companies/bulk-assign-company-owner.ts — sets or clears the owner of many companies
src/server/companies/bulk-set-company-stage.ts — moves many companies to one stage
src/server/companies/run-bulk-companies.test.ts — tests for the bulk runner
src/server/companies/run-bulk-companies.ts — runs a single-company service over many ids, skipping missing ones
src/server/companies/archive-company-work.ts — Cancels a company's open document requests and pauses its active services inside the archive transaction, with permission checks and audit
src/server/companies/confirm-financial-period.ts — Staff confirm a financial period (permission, then write-confirmed-period, re-plan)
src/server/companies/keep-past-financial-periods.ts — Saves periods that ended under the old year end when the FYE changes
src/server/companies/list-financial-periods.ts — Lists stored and derived periods with review flags
src/server/companies/remove-financial-period.ts — Removes a stored period, audit, re-plan
src/server/companies/resume-archived-services.ts — Resumes only the services the archive paused, found via audit rows
src/server/companies/list-company-options.ts — Id and name company options for the picker: type-ahead search, chosen ids first, companies:read
src/server/companies/terminal-company-status.ts — Terminal CompanyStatus set, isTerminalCompanyStatus, ENDED_PAUSE_SUFFIX marker

## src/server/vault/financial (financial reading of vault documents)
src/server/vault/financial/ai-reply-schema.ts — What the model must return
src/server/vault/financial/apply-financial-patch.test.ts — Tests for applyFinancialPatch
src/server/vault/financial/apply-financial-patch.ts — Merges a person's correction onto the current reading
src/server/vault/financial/approve-financial-extraction.ts — Approves a reading
src/server/vault/financial/assert-financial-model.ts — A chosen model must be one the AI connector offers
src/server/vault/financial/blank-financial-values.ts — A reading with nothing on it yet, for a document a person enters by hand
src/server/vault/financial/build-financial-messages.test.ts — Tests for buildFinancialMessages
src/server/vault/financial/build-financial-messages.ts — The two messages sent to the model
src/server/vault/financial/build-financial-values.test.ts — Tests for buildFinancialValues
src/server/vault/financial/build-financial-values.ts — Turns a checked model reply into database values: cents, decimal quantities and UTC-midnight dates
src/server/vault/financial/build-merged-file-name.test.ts — Tests for buildMergedFileName
src/server/vault/financial/build-merged-file-name.ts — Name of a merged document: the first file's name without its extension, plus " merged.pdf", at most 255 characters
src/server/vault/financial/cents-to-input-text.ts — Integer cents (as text) to what a money box shows: "1234.50", no separators
src/server/vault/financial/check-financial-totals.test.ts — Tests for checkFinancialTotals
src/server/vault/financial/check-financial-totals.ts — Reports where the numbers do not agree: a line amount against quantity times unit price (within a cent)
src/server/vault/financial/create-agent-financial-proposal.ts — Agents never change a reading: their change becomes a PENDING proposal on the vault resource for a person to decide
src/server/vault/financial/extract-financial-document.ts — Reads an invoice, receipt or bill from the page text of a vault document with the AI connector
src/server/vault/financial/financial-constants.ts — Shared limits and messages for the financial reading of vault documents
src/server/vault/financial/financial-header-data.ts — The header columns of a reading (everything except the lines)
src/server/vault/financial/financial-input-schemas.ts — Inputs of the financial services
src/server/vault/financial/financial-snapshot.ts — A JSON-safe copy of a reading for the audit log's before and after: money as text, dates as day keys
src/server/vault/financial/financial-system-prompt.ts — Instructions for reading one vendor invoice, receipt or bill
src/server/vault/financial/financial-types.ts — Types shared by the financial services and the review screen
src/server/vault/financial/financial-values-from-row.ts — The stored reading in the same shape the builders use, so a correction can be merged onto it
src/server/vault/financial/fit-image-to-page.test.ts — Tests for fitImageToPage
src/server/vault/financial/fit-image-to-page.ts — Places an image centred on an A4 page (in points), scaled down to fit inside the margin and never enlarged
src/server/vault/financial/flags-to-json.ts — Totals findings as the Json column stores them (always a list, empty when everything agrees)
src/server/vault/financial/get-financial-extraction.ts — The financial reading of a document for the review screen, or null when there is none yet
src/server/vault/financial/line-amount-cents.test.ts — Tests for lineAmountCents
src/server/vault/financial/line-amount-cents.ts — Amount of one line: quantity times unit price, in cents, rounded half away from zero
src/server/vault/financial/list-financial-model-options.ts — The models the picker offers: the default AI connector's default model plus its enabled models
src/server/vault/financial/load-financial-extraction.ts — The reading of one document with its lines in position order, or null when nobody has read or typed it yet
src/server/vault/financial/load-financial-view.ts — The reading as the screens show it, or null when there is none
src/server/vault/financial/load-live-document.ts — The vault document a financial service works on
src/server/vault/financial/mask-financial-input.test.ts — Tests for maskFinancialInput
src/server/vault/financial/mask-financial-input.ts — Masks ID numbers in the document text and in the staff note before either goes to the model
src/server/vault/financial/merge-files-to-pdf.ts — Joins PDF, PNG and JPEG files into one PDF, in the order given
src/server/vault/financial/optional-money-cents.ts — Optional money text to integer cents
src/server/vault/financial/parse-financial-reply.test.ts — Tests for parseFinancialReply
src/server/vault/financial/parse-financial-reply.ts — Reads the model's reply: the JSON object inside it, checked against the reply schema
src/server/vault/financial/parse-money-to-cents.test.ts — Tests for parseMoneyToCents
src/server/vault/financial/parse-money-to-cents.ts — Money typed or read from a document, as integer cents
src/server/vault/financial/parse-quantity.test.ts — Tests for parseQuantity
src/server/vault/financial/parse-quantity.ts — A quantity as a decimal with up to four places ("2", "1.5", "0.2500"), normalised to four places
src/server/vault/financial/read-financial-upload-form.test.ts — Tests for readFinancialUploadForm
src/server/vault/financial/read-financial-upload-form.ts — Reads the upload panel's form data: every "files" entry with bytes, and the options as text
src/server/vault/financial/record-financial-reading.ts — Saves a machine reading in one transaction: the header, the totals findings, the lines (replaced) and an audit row
src/server/vault/financial/run-financial-extraction-safely.ts — Runs one reading for a fresh upload
src/server/vault/financial/sum-cents.ts — Sum of integer cents
src/server/vault/financial/summarize-extraction.test.ts — Tests for summarizeExtraction
src/server/vault/financial/summarize-extraction.ts — One short sentence about how the AI reading of an uploaded file went, or null when no reading was asked for
src/server/vault/financial/to-financial-view.test.ts — Tests for toFinancialView
src/server/vault/financial/to-financial-view.ts — The reading as the screens see it: money as text of integer cents, dates as day keys, flags as stored
src/server/vault/financial/update-financial-extraction.ts — A person's correction of the reading: changed fields are merged, lines replaced when sent, totals checked again
src/server/vault/financial/upload-financial-documents.ts — Files documents into the vault with the upload options: optional merge into one PDF
src/server/vault/financial/upload-financial-schema.ts — Upload options from the upload panel

## src/server/backups/lock
src/server/backups/lock/assert-current-password.ts — requires the current password to change or remove
src/server/backups/lock/change-backup-lock.ts — changes the password (needs the current one)
src/server/backups/lock/confirm-locked-download.ts — password check before a locked download, audited
src/server/backups/lock/get-backup-lock-status.ts — lock status for the screen (backup:read)
src/server/backups/lock/lock-schemas.ts — zod schemas for set, change, remove, locked download and restore
src/server/backups/lock/open-backup-for-restore.ts — plain bytes for restore preview; a locked file only after the password
src/server/backups/lock/read-stored-mime-type.ts — a stored file's mime type from its metadata row
src/server/backups/lock/remove-backup-lock.ts — removes the lock (needs the current password)
src/server/backups/lock/set-backup-lock.ts — sets the first password (backup:update, writer check)
src/server/backups/lock/take-password-check.ts — rate limit (5 a minute, 20 an hour) per person and per backup (new)
src/server/backups/lock/open-backup-seal.ts — the seal for a new backup when a password is set
src/server/backups/lock/open-file-key.ts — checks a typed password against a locked file and returns its key

## src/server/generation
src/server/generation/find-unfilled-placeholders.test.ts — unit tests for finding unfilled placeholders
src/server/generation/find-unfilled-placeholders.ts — finds {{placeholder}} tokens still left as text in a document's HTML
src/server/generation/get-editable-document.ts — A document with what the edit page needs: its HTML, or isWord for a Word document
src/server/generation/prepare-document-body.ts — sanitises edited HTML with the template rules and restores the print table class
src/server/generation/read-editable-html.ts — extracts and cleans the editable body from stored content
src/server/generation/refresh-missing-placeholders.ts — records the unfilled placeholders (and, for Word files, their placeholder text) on the latest batch item after a content save, keeping its other notes
src/server/generation/render-document-pdf.ts — prints edited HTML to a stored PDF with page size and letterhead, and returns where its signature lines stand
src/server/generation/update-document-content.ts — service that saves a draft's edited text, reprints the PDF, bumps the revision and audits
src/server/generation/wrap-document-html.ts — wraps a body in the printable HTML shell
src/server/generation/read-document-anchors.ts — Where the signature blocks of a document stand in its stored PDF. None when the places kept were read from another file, are damaged, or were never read, so a box is never placed by the page of an older print
src/server/generation/stored-sign-anchors.ts — What to write in signAnchors beside the PDF a document gets, so that the two always change together
src/server/generation/read-print-marks.ts — What the stored PDF of a document was printed with, or null when that is not known of this file

## src/server/intake/appliers
src/server/intake/appliers/agent-write-field-keys.ts — field keys for the five new proposal types
src/server/intake/appliers/apply-company-officer.ts — applies accepted officer role and cessation as the approver; refuses if the officer changed
src/server/intake/appliers/apply-contact-merge.ts — merges as the approver (idempotency key = proposal id); refuses on a changed contact
src/server/intake/appliers/apply-deadline-filed.ts — closes the deadline as the approver; needs status and proof accepted; refuses if not open or the due day moved; records a client or outside-firm filer in the proof note
src/server/intake/appliers/apply-task-owner.ts — applies an accepted owner as the approver; refuses if the owner changed
src/server/intake/appliers/apply-task-status.ts — applies an accepted status change as the approver; refuses on a stale status or stages
src/server/intake/appliers/assert-contacts-unchanged.ts — refuses if a contact was removed or changed since the proposal
src/server/intake/appliers/company-officer-applier.ts — applier object `companyOfficerApplier` (claims `officer.role`, `officer.cessationDate`)
src/server/intake/appliers/contact-merge-applier.ts — applier object `contactMergeApplier` (claims `merge.contacts`)
src/server/intake/appliers/deadline-filed-applier.ts — applier object `deadlineFiledApplier` (claims `deadline.status`, `deadline.proofNote`)
src/server/intake/appliers/read-accepted-value.ts — returns an accepted field's value, or undefined
src/server/intake/appliers/read-task-status-change.ts — parses a task-status proposal's changes
src/server/intake/appliers/task-owner-applier.ts — applier object `taskOwnerApplier` (claims `task.owner`)
src/server/intake/appliers/task-status-applier.ts — applier object `taskStatusApplier` (claims `task.status`)
src/server/intake/appliers/assert-live-values-unchanged.ts — Refuses to apply FORM and BIZFILE fields whose record value changed since the item was made
src/server/intake/appliers/assert-live-values-unchanged.test.ts — Tests the stale check when the record already holds the value
src/server/intake/appliers/load-live-field-values.ts — Reads current record values for intake field keys in the stored shapes
src/server/intake/appliers/same-live-value.ts — Compares a stored current value with the live one (empty equals missing, address part by part)

## src/server/mcp/tools
src/server/mcp/tools/assign-task-proposal.ts — MCP `assign_task_proposal`: proposes a task owner (an active member, or none)
src/server/mcp/tools/company-officer-proposal.ts — MCP `company_officer_proposal`: proposes a new role and/or ended appointment for an officer; no ID numbers
src/server/mcp/tools/mark-deadline-filed-proposal.ts — MCP `mark_deadline_filed_proposal`: proposes closing an open deadline with a proof note; the title names an unconfirmed period or unknown filing status
src/server/mcp/tools/merge-contacts-proposal.ts — MCP `merge_contacts_proposal`: proposes merging duplicate contacts; approval needs contacts:delete
src/server/mcp/tools/task-status-proposal.ts — MCP `task_status_proposal`: proposes pause, resume, cancel or complete for a task
src/server/intake/as-record.ts — Treats an unknown value as a plain record when it is one
src/server/intake/optional-text-value.ts — A proposal value as optional text
src/server/intake/patch-money-to-cents.ts — An agent patch's money text as cents
src/server/intake/patch-to-shown-reading.ts — An agent's financial patch as the reading shown to the approver
src/server/intake/shown-financial-reading.ts — Types for the financial reading shown to the approver
src/server/intake/shown-reading-lines.ts — One display line per field and per line item of a shown reading
src/server/intake/snapshot-to-shown-reading.ts — An approval proposal's snapshot as the reading shown to the approver
src/server/intake/summarize-financial-changes.ts — Field-by-field summary of a financial proposal
src/server/intake/summarize-financial-changes.test.ts — Tests for the financial proposal summary
src/server/vault/financial/flag-label.ts — Sentence for one totals finding
src/server/vault/financial/flag-label.test.ts — Tests for the totals finding sentences
src/server/vault/financial/mask-spaced-id-numbers.ts — Masks NRIC/FIN numbers written with spaces or glued to other text
src/server/vault/financial/merge-files-to-pdf.test.ts — Tests for the merge, including oversized image headers
src/server/vault/financial/merge-worker.mjs — Worker thread that merges files into one PDF with pdf-lib
src/server/vault/financial/read-merge-image-size.ts — Reads one image's size from its header before any decode
src/server/vault/financial/resolve-ai-reading.ts — Decides whether an upload is read with AI (by category in Automatic mode)
src/server/vault/financial/resolve-ai-reading.test.ts — Tests for the AI reading decision
src/server/vault/financial/run-merge-worker.ts — Starts the merge worker with memory and time limits
src/server/vault/financial/stale-reading-error.ts — Conflict error when a reading changed since it was shown
src/server/vault/financial/unit-price-from-amount.ts — Unit price from a line amount and quantity
src/server/vault/financial/unit-price-from-amount.test.ts — Tests for the unit price helper
src/server/vault/financial/merge-worker-path.test.ts — Tests that the merge worker file is found from a source URL, a built-output URL and another working directory
src/server/vault/financial/merge-worker-path.ts — finds the worker file from the module's location (new)
src/server/vault/financial/merge-worker-slot.test.ts — Tests the merge slot: one at a time, queue timeout, release
src/server/vault/financial/merge-worker-slot.ts — one merge at a time, 30-second queue (new)
src/server/vault/financial/start-merge-worker.ts — starts the worker thread and logs failures (new)
src/server/migration-import/access/assert-oakcloud-import-access.ts — flag, person, portal and backup:update check.
src/server/migration-import/access/oakcloud-import-enabled.ts — re-exports the flag read from src/lib/env.
src/server/migration-import/audit/import-audit-actions.ts — audit action names.
src/server/migration-import/audit/write-import-audit.ts — writes one import audit row.
src/server/migration-import/import/start-oakcloud-import.ts — starts the import after its checks.
src/server/migration-import/lock/acquire-install-import-lock.ts — non-waiting install-wide import lock.
src/server/migration-import/lock/deferred.ts — externally settled promise helper.
src/server/migration-import/lock/import-lock-key.ts — advisory lock key.
src/server/migration-import/lock/mark-stale-imports-failed.ts — marks crashed runs FAILED.
src/server/migration-import/preview/start-oakcloud-preview.ts — starts a preview.
src/server/migration-import/record/claim-import-run.ts — guarded move into a running state.
src/server/migration-import/record/create-import-record.ts — creates an import row.
src/server/migration-import/record/find-import-by-stored-path.ts — finds the import holding a file.
src/server/migration-import/record/find-import-record.ts — finds an import by id.
src/server/migration-import/record/import-db.ts — raw client or transaction type.
src/server/migration-import/record/import-gate.test.ts — gate and view tests.
src/server/migration-import/record/import-gate.ts — gate for the import button.
src/server/migration-import/record/import-record-types.ts — row and progress types.
src/server/migration-import/record/latest-import-record.ts — newest import on the install.
src/server/migration-import/record/preview-gate-reason.ts — reason a preview is refused.
src/server/migration-import/record/to-import-view.ts — serialisable view for the page.
src/server/migration-import/record/update-import-record.ts — plain row update.
src/server/migration-import/remove/remove-oakcloud-import-file.ts — deletes the stored file, keeps the row.
src/server/migration-import/report/import-report-type.ts — type re-export of the engine report.
src/server/migration-import/run/as-json-value.ts — makes report data JSON-safe.
src/server/migration-import/run/finish-import-run.ts — writes the outcome and its audit row.
src/server/migration-import/run/import-failure-code.ts — maps a failure to a short code.
src/server/migration-import/run/oakcloud-import-engine.ts — re-exports the engine.
src/server/migration-import/run/parse-run-input.ts — validates preview input.
src/server/migration-import/run/progress-writer.ts — throttled progress writes.
src/server/migration-import/run/run-helpers.test.ts — run helper tests.
src/server/migration-import/run/run-schemas.ts — zod schemas for run input.
src/server/migration-import/run/run-tracked-import.ts — runs the engine and records the outcome.
src/server/migration-import/run/staging-folder-for.ts — per-run staging folder.
src/server/migration-import/run/start-tracked-run.ts — takes the lock and starts a run in the background.
src/server/migration-import/run/verify-stored-file.ts — checks the file is present at its size.
src/server/migration-import/staged/is-staged-file-name.ts — safe name check for picking.
src/server/migration-import/staged/list-staged-oakbackups.ts — lists files in the imports folder.
src/server/migration-import/staged/pick-staged-oakbackup.ts — creates an import from a copied-in file. Names an Oakportal backup.
src/server/migration-import/upload/create-upload-guard.ts — streaming magic, size and hash guard; names an Oakportal backup (OAKBKLK1) as its own refusal.
src/server/migration-import/upload/discard-file.ts — removes a failed part file.
src/server/migration-import/upload/finalize-part-file.ts — renames a checked part file.
src/server/migration-import/upload/handle-oakcloud-upload.ts — upload route checks and answer.
src/server/migration-import/upload/hash-file-sha256.ts — streaming SHA-256 of a file.
src/server/migration-import/upload/import-stored-path.ts — builds the stored relative path.
src/server/migration-import/upload/imports-folder.ts — STORAGE_PATH/imports.
src/server/migration-import/upload/is-import-stored-path.ts — validates a stored path.
src/server/migration-import/upload/is-same-origin-request.ts — Sec-Fetch-Site check.
src/server/migration-import/upload/json-response.ts — JSON answer helper.
src/server/migration-import/upload/oakbackup-magic.ts — OAKBAK01 magic check.
src/server/migration-import/upload/oakcloud-import-max-bytes.ts — re-exports the size limit read from src/lib/env.
src/server/migration-import/upload/read-declared-length.ts — reads Content-Length.
src/server/migration-import/upload/read-file-head.ts — reads the first bytes of a file.
src/server/migration-import/upload/read-upload-file-name.ts — reads the upload file name header.
src/server/migration-import/upload/request-checks.test.ts — request, path and limit tests.
src/server/migration-import/upload/resolve-import-file.ts — resolves a stored path inside the imports folder.
src/server/migration-import/upload/store-upload-body.ts — streams the body to disk and returns its hash.
src/server/migration-import/upload/stream-upload-to-part-file.ts — pipes the body to a part file.
src/server/migration-import/upload/upload-guard.test.ts — guard tests.
src/server/migration-import/upload/upload-oakcloud-backup.ts — upload service: access, store, row, audit.
src/server/migration-import/upload/upload-refusal-message.ts — refusal sentences, including the one for an Oakportal backup.
src/server/migration-import/upload/upload-refused-error.ts — error for a refused body (wrong file, Oakportal backup, too large, empty, stream).
src/server/migration-import/upload/wrong-magic-reason.ts — why a file without the Oakcloud magic is refused (Oakportal backup or not Oakcloud)
src/server/auth/burn-reset-token.ts — uses up a password reset link so it can no longer be tried
src/server/esigning/remind-signers.ts — emails waiting signers their existing link again (a reminder, or the invitation or "your turn" to one never reached), each at most once an hour; returns who was skipped, not emailed or invited
src/server/esigning/unlock-recipient.ts — lifts a signer's access-code lock, also for a signed signer after completion (audited; esigning:update)
src/server/esigning/unpin-signer.ts — unpins a quick signer, audited (needs esigning:create and contacts:read)
src/server/forms/assert-forms-person.ts — refuses agents and Score for mail sent to the public from forms
src/server/forms/draft-reminder-limits.ts — limits for draft reminders: one per draft per 24 hours, five per form per hour
src/server/intake/accept-and-apply-proposal.ts — three-phase Apply accepted changes: claim and accept, run appliers with no transaction open, settle (undo if nothing applied)
src/server/intake/format-agent-write-value.test.ts — tests the readable text of merge, owner and status values in intake
src/server/intake/format-agent-write-value.ts — readable text for merge and owner values of agent proposals
src/server/intake/format-intake-field-value.ts — text for one intake field, reading single-word agent statuses as words (not vault.request., setting. or delete. values)
src/server/intake/is-agent-write-field.ts — true for agent write fields (task, merge, officer, deadline, newCompany, service, envelope and more) that need their own Accept; a new company read from a BizFile is not one
src/server/intake/is-agent-write-field.test.ts — Tests for isAgentWriteField
src/server/intake/run-appliers.ts — runs accepted fields through their appliers and collects applied keys and failures
src/server/intake/settle-proposal.ts — settles a claimed item as APPLIED or PARTIAL and writes the audit row in a transaction
src/server/recycle-bin/purge-limit.ts — the most rows one purge run takes per kind
src/server/recycle-bin/find-replaced-word-templates.ts — The Word templates whose place an Oakportal version took and nobody went back to; the nightly clean-up leaves them
tests/integration/esigning-remind-signers.test.ts — tests reminders keep links and lockouts, and run once an hour per signer
tests/integration/esigning-reminders-job.test.ts — The daily reminder job counts failed mails in its summary
tests/integration/esigning-reminder-rules.test.ts — One hour per signer on every path, the reminder before expiry, and saved mail outcomes
tests/integration/esigning-expiry-policy.test.ts — Expiry counted from sending for fresh, old and lapsed drafts, by direct and resumed send; digest unchanged without days
tests/integration/forms-remind-draft.test.ts — tests draft reminder throttles, expiry, archived forms, neutral greeting and audit
tests/integration/intake-accept-and-apply.test.ts — tests accept-and-apply in one step, agent changes needing their own Accept, and the failure reason field
tests/integration/password-reset-limits.test.ts — tests reset attempt limits, link burn-out and refusing the pre-history password
tests/integration/read-guards.test.ts — tests permission guards on service counts and template document counts
tests/integration/esigning-unlock-recipient.test.ts — tests unlockRecipient lifts the lock, is audited, needs esigning:update and refuses non-live envelopes
tests/integration/advisory-lock-pool.test.ts — A job under the lock can still query with a pool of one
tests/integration/archive-company-stops-work.test.ts — Archive cancels requests and pauses services; refused without permission; reminders and Home skip archived companies
tests/integration/backup-download-route.test.ts — GET /setup/backup/[id]/download route permission, workspace, locked and happy-path tests
tests/integration/backup-snapshot.test.ts — A row committed mid-backup does not appear in a later model read
tests/integration/billing-regenerate.test.ts — Tests for H3, M15, M16 and H4 billing
tests/integration/billing-legacy-duplicates.test.ts — Earlier-run rows adopted not repeated, banner count, and the duplicate repair
tests/integration/cancel-request.test.ts — CancelRequest service and cancelDocumentRequestAction tests
tests/integration/contact-from-response.test.ts — On the real database: the list of form submissions, the contact made from one, and the link between them
tests/integration/contact-id-check-schema.test.ts — Tests for the contact schema ID check
tests/integration/contact-screening.test.ts — Screening results: Admin only, one decision for a possible match, and kept in a merge
tests/integration/contact-merge-links.test.ts — Merge keeps the primary and point-of-contact flags and re-points the other references and pinned signers
tests/integration/deadline-periods-first-period.test.ts — Confirm, remove and list periods; worked-on deadlines kept; validation and permissions
tests/integration/overview-stored-financial-periods.test.ts — Tests that the overview reads only this company's stored financial periods in this workspace, earliest first
tests/integration/deadline-periods-fye-change.test.ts — FYE change keeps past deadlines, flags the gap period, stays stable
tests/integration/deadline-reconcile-archived.test.ts — Archived company deadlines are not touched
tests/integration/document-request-actions.test.ts — Create and send document-request action refusal and happy-path tests
tests/integration/document-request-partial-send.test.ts — Partial mail failure on an agent request is not re-sent
tests/integration/send-document-request-mail.test.ts — A first send of a document request: a maybe-sent recipient keeps its claim, a failed one is left open, and all-failed releases the request
tests/integration/esigning-mail-outside-tx.test.ts — Tests that remind and resend hold no lock while the mail goes out
tests/integration/esigning-public-privacy.test.ts — Consent needs the code; public certificate hides restricted names
tests/integration/forms-public-double-submit.test.ts — Tests for M7 replace-on-reupload and M8 idempotent submit
tests/integration/intake-stale-apply.test.ts — Tests for H6 and the M23 intake paths
tests/integration/list-paging-and-pickers.test.ts — Covers paging, the merged-contact filter, search past 200, and the chosen company staying in the picker
tests/integration/role-management.test.ts — Role create, rename, delete, assign and permission-matrix tests (services and actions)
tests/integration/scoped-tx-pool.test.ts — Scoped transaction writes work with a pool of one and still refuse during a restore
tests/integration/sign-in-lockout.test.ts — Tests for M9 and M10
tests/integration/stage-service-deadlines.test.ts — Create service stage gives the service deadlines at once
tests/integration/start-scheduler.test.ts — StartScheduler gate, core job registration and idempotence tests
tests/integration/upload-route.test.ts — Public POST /r/[token]/upload route refusal and happy-path tests
tests/integration/version-and-partial-fixes.test.ts — Tests for M20 (new version binned and restored) and M21 (archive refused while in use)
tests/integration/forms-public-failed-submit-keeps-draft-file.test.ts — Failed submit keeps the draft file; successful submit removes the replaced one
tests/integration/review-round-fixes.test.ts — Failing-first tests for the five review items
tests/integration/billing-postpaid-reopen.test.ts — Postpaid reopen and Not required tests
tests/integration/company-picker.test.ts — Company options and Services roster paging tests
tests/integration/task-board-pipelines.test.ts — Tests the per-pipeline counts and the pipelineId list filter
tests/integration/list-board-stages.test.ts — Tests the board stage list: live version's stages in order, tasks:read only
tests/integration/task-generated-document-outcome.test.ts — Tests the document a Generate Document stage may link (live, the task company's)
tests/integration/actions-backup-restore.test.ts — Restore backup server action
tests/integration/actions-companies-update.test.ts — Update company server action
tests/integration/actions-connectors-save.test.ts — Save connector server action
tests/integration/connector-first-default.test.ts — integration tests that the first AI connector is the default (SMTP is not), and the AI rule (default, only enabled, needs a default) with a mocked provider
tests/integration/actions-contacts-merge.test.ts — Merge contacts server action
tests/integration/actions-money-fx.test.ts — Create and delete manual rate server actions
tests/integration/actions-users.test.ts — Invite user and remove member server actions
tests/integration/client-link-greeting.test.ts — The client link preview greets the first signer to sign or the first request recipient, never anyone from another workspace
tests/integration/contact-update-stored-type-check.test.ts — Update-contact check against the stored ID type
tests/integration/csv-export-routes.test.ts — Five CSV export routes: refusal and attachment checks
tests/integration/esigning-public-routes.test.ts — Decline, consent and keepalive route tests (refusal and happy path)
tests/integration/esigning-signer-side.test.ts — Signer-side tests: initials, decline notice, void after signing, next steps, no public address.
tests/integration/signing-lock-order.test.ts — Runs save, unlock, finalise and send against each other in both orders, and the reason a changed document is not sent
tests/integration/esigning-envelope-sender.test.ts — When someone else sends an envelope, the signer's pages and the decline notice use the sender; an inactive one is never named or replaced
tests/integration/mcp-route.test.ts — MCP route refusals and one happy initialize and tools/list
tests/integration/picker-lists-uncapped.test.ts — Chart-of-accounts and e-sign company lists are short and keep the chosen company; a generated row finds its company
tests/integration/resend-failed-recipients.test.ts — Partly sent request shows the unsent recipient and resends only to them
tests/integration/unlink-microsoft-account.test.ts — unlinking a Microsoft account: permission, audit without the id, no-op when none, and the role guard (nobody unlinks a member whose role holds more than their own)
tests/integration/sign-in-global-limit.test.ts — Burst and success-not-counted tests for the global limit
tests/integration/terminal-company-status-stops-work.test.ts — Pause, resume and permission-refusal tests for terminal status changes
tests/integration/vault-filed-not-read.test.ts — Service, permission, conflict, counts, filter and audit tests
tests/integration/verify-public-routes.test.ts — Certificate check POST and signed download GET route tests
tests/integration/proposal-result-shape.test.ts — Agent writes in four modules return { kind: "proposed", proposalId }
tests/integration/proposal-source-index.test.ts — Tests the index the response search uses to find intake items
tests/integration/round3-review-fixes.test.ts — Tests for SHOULD 5, 6, 7 and the task proposal shape
tests/integration/esigning-access-code-routes.test.ts — Integration tests for the signing code request and verify-code routes
tests/integration/esigning-signer-file-route.test.ts — Integration tests for the signer document file route
tests/integration/intake-resume-precheck.test.ts — Integration tests for the resume pre-check
tests/integration/oakcloud-upload-route-refusals.test.ts — Route-level refusal and happy-path tests for the staff Oakcloud upload route
tests/integration/vault-move-back-to-review.test.ts — Tests for the undo and the status after a later reading
tests/integration/vault-approved-leaves-review.test.ts — An approved reading leaves the review count, filter and label
tests/integration/vault-status-agree.test.ts — vault cards, filter, row label and file page agree for a document with no processing record
tests/integration/deadline-tiles-agree.test.ts — Overdue, To be confirmed and Pending filing counts equal their filtered lists and add up to Open; Date to check finds every deadline needing a check
tests/integration/deadline-no-owner.test.ts — The No owner filter lists, totals and groups only deadlines with neither a monitoring owner nor a client owner
tests/integration/deadline-next-action.test.ts — Overdue deadlines that should not just be filed: Home, Score offer, agent proposal and roster warnings
tests/integration/search-palette-documents.test.ts — Palette search finds documents, vault files and forms with a second line, and respects permissions
tests/integration/search-palette-deadlines.test.ts — Palette search finds open deadlines by rule name with company and due date, only for a person who may read deadlines
tests/integration/verify-lookup-route.test.ts — Integration tests for the certificate lookup redirect
tests/integration/word-template-backfill.test.ts — Tests for saving what a Word template needs
tests/integration/word-template-features.test.ts — Tests for Word templates: resolutions, address, contacts and officers
tests/integration/word-template-real-pdf.test.ts — Tests for a Word document with a real PDF
tests/integration/agreements-list.test.ts — Test: Money > Agreements list, search, dates, company, status and renewing filters before the row cap, permissions, template rule and choices
tests/integration/fx-rates-list.test.ts — Test: exchange rate search and the latest-per-currency view in the database
tests/integration/contacts-communication-phase2.test.ts — Integration tests: main email and phone, last-four search, role links, call log edit and remove
tests/integration/esigning-completed-files.test.ts — Tests the zip, the downloaded names matching the listed names (also in the list's popup), combined files and access
tests/integration/esigning-recipient-links.test.ts — Tests who gets a link from Copy all links, the audit row and refusals, and that consent clears a failed-mail notice
tests/integration/esigning-schedule.test.ts — Tests expiry and reminder changes, refusals, the next reminder (also after an unsent one) and the race with the expiry job
tests/integration/signature-ids.test.ts — Tests: the ID of a signature
tests/no-hex-in-components.test.ts — Scan test for hex colours in components
src/server/home/fold-form-c-items.test.ts — tests the folded Form C row and its link
src/server/intake/claim-and-accept-fields.ts — phase 1 of accept-and-apply: one short transaction that claims the item and accepts the shown changes
src/server/intake/undo-accept-and-claim.ts — compensating transaction: puts the item back to PENDING and the accepts back to undecided when nothing applied
src/server/intake/settle-after-apply.ts — phase 3 of accept-and-apply: settles the item with retries and never releases it after changes were applied
src/server/esigning/event-change.ts — Reads the "change" note from event metadata
src/server/esigning/public/access-code-locked-message.ts — The signer-facing locked text
src/server/esigning/public/certificate-event-label.test.ts — Certificate wording test
src/server/esigning/public/lock-access-code.ts — Guarded lock write that an unlock cannot be undone by
src/server/intake/extraction/bizfile-model-choice.ts — The BizFile AI model choices (Auto, Mistral, GPT, Claude, Gemini), their labels and zod schema
src/server/intake/extraction/pick-configured-model.test.ts — Its test
src/server/intake/extraction/pick-configured-model.ts — Picks the connector model that names the chosen family
src/server/intake/extraction/resolve-bizfile-model.ts — Checks the chosen BizFile AI model against the AI connector and returns its model id
src/server/intake/extraction/resolve-bizfile-model.test.ts — Tests Auto, no connector, a default needed, and other connector errors
src/server/forms/public/build-form-view-cookie.ts — Builds the session cookie that marks a browser as already counted for a form.
src/server/forms/public/check-form-view-rate.ts — Per-address (salted hash) and per-form limit for counted form views.
src/server/forms/public/default-choice-answers.test.ts — Tests preselected choices and the adding of locked ones to a post
src/server/forms/public/default-choice-answers.ts — The preselected choices a fresh form page starts with, and for each entry of a repeating section up to its fewest
src/server/forms/public/form-view-cookie-name.ts — The name of the per-form view cookie.
src/server/forms/public/form-view-cookie.test.ts — Tests for the view cookie, the pixel and the salted address hash.
src/server/forms/public/form-view-pixel.ts — The one-pixel GIF answer for a form view, with an optional cookie.
src/server/forms/public/form-view-rate-rules.ts — Rate rules for counted form views.
src/server/forms/public/group-public-fields.test.ts — Tests for group-public-fields: the public page's rows in order, each repeating section as one item.
src/server/forms/public/group-public-fields.ts — The public page's rows in order, each repeating section as one item
src/server/forms/public/handle-entries-post.ts — Add or remove an entry from the button pressed: reads the page posted (the whole form when it is not paged), changes the count, saves only that page on the draft (even when saving for later is off) and returns to the section on the same page
src/server/forms/public/handle-form-view.ts — Handles GET /f/<publicId>/seen: resolve, cookie, access, rate limit, then count one view.
src/server/forms/public/has-form-view-cookie.ts — Whether a Cookie header carries the form's view cookie.
src/server/forms/public/hash-view-address.ts — Daily salted HMAC of a visitor address, used only as a rate-limit key.
src/server/forms/public/hidden-entry-keys.ts — The entry keys a rule hides, entry by entry, written over plain fields so the browser can run it
src/server/forms/public/record-form-view.ts — Adds one to Form.viewsCount without touching updatedAt.
src/server/vault/count-vault-folders.ts — Counts documents per mockup folder, in the mockup's order.
src/server/vault/vault-folder-map.ts — The seven mockup vault folders and the table mapping the eleven categories onto them.
src/server/vault/vault-folder-of.test.ts — Tests for the vault folder mapping and counts.
src/server/vault/vault-folder-of.ts — The folder a vault document shows in (signed and screening by type, the rest by category).
src/server/intake/summarize-changes.test.ts — Tests that the intake summary shows the proposed sender address
src/server/intake/refresh-current-values.ts — Refreshes the stored current values of an open item when it is viewed
src/server/intake/assert-can-end-company.ts — Before applying, checks the approver holds the vault and services update permissions when accepted fields move a company into a terminal status
src/server/intake/assert-can-resume-company.ts — Pre-check that refuses a whole intake apply when moving a company back to live would resume services without services:update
src/server/tasks/complete-task-stage-in-tx.ts — Completes a stage inside an open transaction, with a conditional close that refuses a second completion
src/server/tasks/build-task-where.test.ts — Tests for build-task-where
src/server/tasks/is-db-sorted-task-key.ts — True when the database can order the list under this sort (the task's own title and due date), so it can also cut the page
src/server/tasks/previous-task-status.ts — The status a task had just before it moved into its current one, read from its status-change history (nothing extra is stored)
src/server/tasks/resume-target-status.test.ts — Tests for resume-target-status
src/server/tasks/resume-target-status.ts — The status a resumed task goes back to: the one it had before it was paused or marked waiting (when that is known), unless its
src/server/tasks/status-in-json.test.ts — Tests for status-in-json
src/server/tasks/status-in-json.ts — The "status" text inside an audit entry's before or after snapshot, or null when it has none
src/server/tasks/task-order-by.test.ts — Tests for task-order-by
src/server/tasks/task-order-by.ts — The database order of the task list
src/server/tasks/task-sort-keys.ts — The columns of the tasks table that sort it (the keys are the table's column keys, so they are also the ?sort= values)
src/server/tasks/task-sort-value.test.ts — Tests for task-sort-value
src/server/tasks/task-sort-value.ts — What a task sorts on under a column key: the words the table shows (company, status, stage, owner) or the stored value (title,
src/server/tasks/cap-task-matches.test.ts — Tests for cap-task-matches
src/server/tasks/cap-task-matches.ts — Cuts a list read with one extra row (cap + 1) down to the cap, and says whether the cap cut anything off
src/server/tasks/previous-task-status.test.ts — Tests for previous-task-status
src/server/tasks/task-sort-cap.ts — The most tasks loaded at once for a sort done in memory (company, status, stage, owner)
src/server/tasks/task-sort-order.test.ts — Tests for task-sort-order
src/server/tasks/stages/approval-decision-mode.ts — What the current person may do on an Approval stage (approver, manager or nothing)
src/server/tasks/stages/find-or-create-service.ts — Links the service a company already has or creates it, for the Create service stage
src/server/tasks/stages/is-stage-claim.ts — Whether a linkedRecordId is only a claim marker
src/server/tasks/stages/stage-claim-marker.ts — The claim marker value and expiry for a stage's linkedRecordId
src/server/tasks/stages/sync-linked-stages.test.ts — Tests that one failing stage does not stop the stage sync
src/server/tasks/stages/with-stage-claim.ts — Claims a stage with a conditional update before an action with outside effects, and releases it on failure
src/server/vault/folder-match-of.ts — The category and type pairs that file into one vault folder
src/server/vault/load-vault-folder-groups.ts — Counts one client's documents by category and type in a grouped query
src/server/migration-import/upload/is-same-origin-request.test.ts — Tests the same-origin check, including plain-HTTP local addresses without Sec-Fetch-Site
src/server/migration-import/remove/delete-oakcloud-import.ts — Deletes an import entry with its file and reports; refused while a run is going; imported data stays
src/server/home/first-step.ts — Type for one line of the Home first-steps list
src/server/home/load-first-steps.ts — What a brand-new firm still has to set up, shown per permission; null once it has a company or nothing is visible
src/server/home/active-company-filter.ts — Where-fragments that hide rows of archived companies, keeping rows with no company
src/server/home/build-system-notices.test.ts — Unit test for the notice builder
src/server/home/build-system-notices.ts — Builds the mail and scheduler notice texts
src/server/home/load-system-notices.ts — Loads notices for Admins only (connectors:update); the mail notice follows the workspace's real mail transport (Microsoft 365 sending counts as on)
src/server/home/build-job-notices.test.ts — Tests for the job notices
src/server/home/build-job-notices.ts — Builds the failed/late job notices
src/server/home/build-backup-notices.ts — Builds the one backup notice: none scheduled, no good backup, or the last one is old
src/server/home/build-backup-notices.test.ts — Tests for the backup notice
src/server/home/load-backup-notices.ts — Loads the backup notice for people who may manage backups
src/server/home/load-job-statuses.ts — Loads job statuses for Admins when the scheduler is on
src/server/home/need-a-fix-shared-sources.ts — Start here kinds that Need a fix also covers
src/server/home/need-fix-total.ts — the Need a fix headline total: the More count plus the Start here item when it is a fix
src/server/home/format-need-fix-categories.ts — " (a, b and c)" for the kinds of trouble that need a fix
src/server/home/need-fix-categories.ts — The kinds of trouble the Need a fix rows are about, for the Home subtitle
src/server/home/need-fix-categories.test.ts — unit tests for the Need a fix kinds
src/server/home/need-fix-total.test.ts — unit tests for the Need a fix headline total
src/server/home/pick-need-a-fix-rows.test.ts — Tests for the Need a fix row picker
src/server/home/pick-need-a-fix-rows.ts — Need a fix rows: the first few, with the duplicated-charges row always kept
src/server/migration-import/run/grant-importer-admin.ts — Makes the person who clicked Import now Admin of the workspaces this run created.
src/server/audit-log/mask-audit-row.ts — The one place an audit row is masked for display: ID numbers in summary, before and after (S••••567A)
src/server/vault/searchable-term.ts — Search text for page text, or null when it is an ID number (a raw ID number never matches page text)
src/server/vault/financial/mask-financial-view.ts — Masks ID numbers in the vendor, document number and line descriptions of the reading as shown
src/server/vault/financial/keep-stored-when-masked.ts — Keeps the stored original when a save posts back the masked display text of a vendor, document number or line description
src/server/forms/reveal-response-id-numbers.ts — Service: unmasked ID numbers kept in one response (contacts update + forms read, person only), with a VIEW audit entry that holds the required reason
src/server/assistant/delete-conversation.ts — Deletes one own conversation and audits it
src/server/assistant/find-own-conversation.ts — Loads own conversation; others read as not found
src/server/assistant/get-conversation.ts — Opens one own conversation with its messages
src/server/assistant/has-saved-conversations.ts — True when the person has any saved conversation (the profile menu shows the page only then)
src/server/assistant/list-conversations.ts — Lists own conversations, newest first
src/server/assistant/own-person.ts — Owner-only guard (person actor with a user id)
src/server/assistant/rename-conversation.ts — Renames one own conversation and audits it
src/server/assistant/schemas.ts — Zod schemas for messages, title and ids
src/server/audit-log/mask-audit-row.test.ts — Tests audit row masking of passport values under ID keys
src/server/csv-export/build-csv.ts — Rows of text to safe CSV (reuses escapeCsvCell, CRLF)
src/server/csv-export/company-history-where.ts — Company history filter (own, vault, e-signing, kind)
src/server/csv-export/csv-download-response.ts — CSV Response (BOM, attachment, no-store, truncated header)
src/server/csv-export/csv-error-response.ts — JSON error Response with the right status
src/server/csv-export/csv-export.test.ts — Unit tests for CSV, injection guard, file name, response, ACRA CSV
src/server/csv-export/csv-file-name.ts — Download name with slug and Singapore date
src/server/csv-export/export-acra-entities.ts — Service: ACRA register rows for CSV, in the page's search and order, audited
src/server/csv-export/export-company-history.ts — Service: company history rows for CSV, masked, audited
src/server/csv-export/export-contact-history.ts — Service: contact history rows for CSV, masked, audited
src/server/csv-export/require-history-export-access.ts — Audit read or own-resource read check
src/server/csv-export/schemas.ts — Export caps and zod schemas (history, ACRA)
src/server/generation/drafts/build-draft-title.test.ts — Tests for the title builder
src/server/generation/drafts/build-draft-title.ts — Makes a draft's title from template names and counts
src/server/generation/drafts/delete-wizard-draft.ts — Deletes an own draft (by hand or after generating), audited
src/server/generation/drafts/discard-wizard-drafts.ts — Discards several own drafts, one at a time, with what happened to each
src/server/generation/drafts/get-wizard-draft.ts — Loads one own draft to resume
src/server/generation/drafts/settle-draft-origins.ts — Works out where a person in an older draft was found
src/server/generation/drafts/list-wizard-drafts.ts — The person's own unfinished generations as rows of the list of documents
src/server/generation/drafts/load-draft-documents.ts — The companies and documents of one unfinished batch, for its row in the list
src/server/generation/drafts/has-answer.ts — True when anything was given in a part of what a draft keeps
src/server/generation/drafts/wizard-draft-limit.ts — How many of the person's unfinished drafts the list of documents shows
src/server/generation/drafts/has-older-wizard-drafts.ts — Whether the person has more saved drafts than the list shows
src/server/generation/drafts/save-wizard-draft.ts — Saves or updates the person's wizard draft, over nothing another window saved, audited
src/server/generation/drafts/claim-wizard-draft.ts — Takes a saved draft for the batch made from it, at the version the page saw, once
src/server/generation/drafts/draft-clash-error.ts — The error of a draft that another window changed, made or discarded first
src/server/generation/drafts/schemas.ts — Zod schemas for the wizard state and save input
src/server/generation/read-generated-docx.ts — Service: permission check, build and store on first use, serve, audit.
src/server/generation/render-document-docx.ts — Builds a generated document's Word file with its own page size, margins and letterhead.
src/server/generation/render-document-docx.test.ts — The letterhead of the Word file has the font it has in the PDF
src/server/migration-import/run/find-earlier-importer.ts — Finds who ran the earlier import of the same backup that created a workspace
src/server/migration-import/run/grant-admin-in-workspace.ts — Grants Admin of one created workspace and audits it
src/server/migration-import/run/grant-failed-run-workspaces.ts — Grants for a run that ended with no report
src/server/migration-import/run/record-created-workspace.ts — Writes created workspace ids on the import row
src/server/templates/discard-partial-draft.ts — Discards a section's draft, audited
src/server/templates/get-partial-draft.ts — Reads a section's draft
src/server/templates/save-partial-draft.ts — Saves or replaces the unpublished draft of a section, audited; a save with no wording keeps the wording there; refuses when the page is out of date
src/server/templates/lock-partial.ts — locks one section row until the transaction ends, so two saves cannot both pass the page check
src/server/templates/require-partial-unchanged.ts — refuses a section save when the version or draft changed since the page loaded
src/server/vault/financial/keep-stored-when-masked.test.ts — Tests for it
src/server/vault/financial/restore-masked-id-numbers.test.ts — Tests for it
src/server/vault/financial/restore-masked-id-numbers.ts — Swaps masked tokens in an edited value back to the stored originals, or refuses
src/server/vault/financial/write-financial-lines.ts — Rewrites a reading's lines, keeping the ids of lines it already had
src/server/vault/split/assert-valid-ranges.ts — Checks ranges are in bounds and do not overlap
src/server/vault/split/build-part-pdf.ts — Builds one part's PDF with pdf-lib
src/server/vault/split/build-split-part-name.ts — Names a part file "Name (pages 1-2).pdf"
src/server/vault/split/format-page-range.ts — Formats a range as "3" or "1-2"
src/server/vault/split/load-split-source.ts — Opens the original PDF or refuses with a clear message
src/server/vault/split/parse-page-ranges.ts — Reads "1-2,3" into ranges
src/server/vault/split/ranges-from-split-points.test.ts — Unit tests for the range helpers
src/server/vault/split/ranges-from-split-points.ts — Turns cut points into ranges
src/server/vault/split/split-schema.ts — Zod schema for the split input (2 to 50 ranges)
src/server/vault/split/split-types.ts — PageRange and result types
src/server/vault/split/split-vault-document.ts — Splits a PDF vault document into per-range documents (permissions, checks, files first, then rows, cleanup on failure)
src/server/vault/split/write-split-rows.ts — One transaction: part documents, processing rows, pages, contacts, links, history, audit, original marked SPLIT_DONE
src/server/vault/option-cap.ts — Caps for the vault company and contact pickers
src/server/vault/sync-version-latest.ts — Keeps the isLatest flag of the replaced version right when a newer version is binned or restored
src/server/vault/file-vault-document-without-reading.ts — Service: file a pending document without reading (permission, audit, history)
src/server/vault/leave-filed-not-read.ts — Helper: leaves FILED_NOT_READ for pending review when a financial reading is saved
src/server/vault/move-vault-document-back-to-review.ts — Undo of File without reading: FILED_NOT_READ back to Pending review (vault:approve, audit, history event)
src/server/vault/vault-sort-keys.ts — the vault queue columns that sort the list
src/server/vault/get-vault-ai-state.ts — whether the vault can read with AI: ready, needs a default (several on, none default), or none
src/server/vault/has-indexed-vault-text.ts — whether any vault page has text, so search inside can explain an empty result
src/server/vault/sort-vault-ids.ts — the ids of one page of the vault queue in a column sort order
src/server/vault/vault-file-sort-name.ts — the file name the vault list shows (masked, then readable), used as the name sort key
src/server/vault/vault-file-sort-name.test.ts — Test: the name sort key is built from masked names and ties hold
src/server/vault/vault-file-kind.ts — what the vault viewer and Split treat a file as, from its stored file type (shared by the button and the split action)
src/server/vault/vault-file-kind.test.ts — tests for vaultFileKind
src/server/backups/restore-schemas.ts — Zod schema (backup id, password, typed `RESTORE`).
src/server/backups/restore-workspace-backup.ts — The restore service.
src/server/backups/missing-files-warning.ts — Warning text
src/server/backups/read-last-restore.ts — Last restore audit entry
src/server/generation/discard-replaced-docx.ts — Deletes a stored Word file or PDF after commit, unless a kept version names it
src/server/generation/write-rendered-word-item.ts — Saves a filled Word file as the document's file and marks the item generated. The text is blank on purpose (a Word document has no editable text here); contentJson keeps the Word record, which is how the document is known to be a Word document. One short transaction.
src/server/migration-import/run/created-workspace-entry.ts — Type and parser for the {workspaceId, createdById} entries recorded by an import
src/server/migration-import/run/workspace-has-active-admin.ts — True when the workspace has an active member on its system Admin role
src/server/migration-import/run/is-active-admin-of.ts — True when a person is an active Admin of a workspace
src/server/shell/palette-companies.ts — Palette companies ranked in SQL, up to 6.
src/server/shell/palette-contact-emails.ts — The email shown for each palette contact's second line: Main or general, else one kept for a company, named
src/server/shell/palette-contacts.ts — Palette contacts ranked in SQL, up to 6, never matching an ID number.
src/server/shell/palette-forms.ts — Forms whose title matches the typed text, for the search palette
src/server/shell/palette-deadlines.ts — Open deadlines whose rule name matches the typed text, for the search palette
src/server/shell/palette-generated-documents.ts — Generated documents whose title matches the typed text, for the search palette
src/server/catalog/list-scope-partials.ts — Live sections plus archived ones still pinned by a variant
src/server/shell/palette-ranking.test.ts — New tests for `paletteCompanies` and `paletteContacts`: own-name ranking, cap of 6, permission, workspace scope, ID numbers never matched.
src/server/shell/palette-vault-documents.ts — Vault documents whose file name matches the typed text (masked), for the search palette
src/server/esigning/discard-envelope-draft.ts — Throws away a never-sent draft (soft delete, audited); a sent envelope is refused
src/server/esigning/effective-envelope-status.ts — Status staff see: an overdue sent or in-progress envelope reads EXPIRED.
src/server/esigning/effective-status-where.test.ts — Tests for the status helper and filter.
src/server/esigning/effective-status-where.ts — Database filter for "effective status is one of these".
src/server/esigning/lapsed-where.ts — Filter for live envelopes already past expiry.
src/server/esigning/public/collapse-certificate-events.test.ts — Tests for the collapse.
src/server/esigning/public/collapse-certificate-events.ts — Folds runs of consecutive "Corrected" certificate lines into one line with a count.
src/server/templates/create-partial-from-name.ts — Creates a section with a free `-2`, `-3` suffix.
src/server/templates/partial-reference-name.test.ts — Tests for it.
src/server/templates/partial-reference-name.ts — Reference name from a typed name, with random fallback.
src/server/templates/live-templates-using-partial.ts — Live templates that print a section, also through another section or as a standard resolution; in a transaction or outside one
src/server/templates/partial-usage.test.ts — Tests for paging and sections inside sections
src/server/templates/word-file-cache.ts — What the last check of each Word template file found, so lists need not read every file each time. Keyed by storage key and checksum (a replaced file has a new key). Entries expire after ten minutes, and a generation that finds the file wrong forgets its entry.
src/server/agreements/live-agreement-envelope-where.ts — Where-clause for live agreement envelopes, using effective status
src/server/esigning/assert-not-lapsed.ts — Refuses staff link actions on an envelope past its expiry (void stays allowed)
src/server/esigning/public/was-not-emailed.ts — True when a resend event says `emailed: false`
src/server/contacts/id-type-applies.test.ts — Tests
src/server/contacts/id-type-applies.ts — Whether a stored ID type still fits a contact type
src/server/contacts/build-contact-where.ts — Contact list where clause (type, company, search, ID hash), shared by the list and the count
src/server/contacts/check-id-number.ts — Zod refinement that checks the NRIC/FIN check letter when the ID type is NRIC or FIN
src/server/contacts/count-listed-contacts.ts — Count of contacts matching the same search, type and company as the list (pager total)
src/server/contacts/find-similar-contacts.ts — Finds existing contacts that look like a contact about to be added (matching name, email or phone)
src/server/contacts/id-number-problem.ts — One shared rule: message for an NRIC/FIN number with a wrong check letter, or null
src/server/contacts/name-match-reason.ts — Says why two contacts with matching names are a possible duplicate, if they are
src/server/esigning/public/is-draft-edit.test.ts — Tests for it
src/server/esigning/public/is-draft-edit.ts — Decides whether a CORRECTED event is a pre-send draft edit
src/server/forms/public/page-field-errors.test.ts — Tests it.
src/server/forms/public/keep-typed-answers.ts — Writes a wrong answer's typed text back onto the draft (never an ID), uncut
src/server/forms/public/page-field-errors.ts — Which questions (and which entries of a section) a draft's answers still get wrong (rules included), one line each
src/server/forms/public/parse-bad-keys.test.ts — Test
src/server/forms/public/parse-bad-keys.ts — Checks bad keys against the form's keys
src/server/forms/public/read-faq-block.test.ts — Tests reading an imported FAQ block
src/server/forms/public/read-faq-block.ts — The FAQ block an imported paragraph shows: sanitised questions and answers, search text, search on by default, and the main fold toggle
src/server/forms/public/read-repeat-answers.test.ts — Tests for read-repeat-answers: the entries posted for each repeating section: one list per question.
src/server/forms/public/read-repeat-answers.ts — The entries posted for each repeating section: one list per question, one slot per entry, read from names built from the form's own definition
src/server/forms/public/stored-id-state.ts — Tells which ID questions a draft holds a stored ID for, and which were cleared
src/server/forms/public/to-rich-content.test.ts — Tests: toRichContent
src/server/forms/public/to-rich-content.ts — Stored help or body text as shown to the public: plain text (line breaks kept) or sanitised HTML
src/server/forms/public/upload-accept.test.ts — Tests for uploadAccept
src/server/forms/public/upload-accept.ts — The accept attribute of a file box: the default extensions or those of the question's types
src/server/forms/public/upload-limits.test.ts — Tests for uploadLimits
src/server/forms/public/upload-limits.ts — The upload rules of one file question: size (25 MB at most), types, and one file or up to ten
src/server/forms/public/upload-rejected-text.test.ts — Tests for uploadRejectedText
src/server/forms/public/upload-rejected-text.ts — The reason line under a file question whose file failed the type or size check, naming the question's types and size limit
src/server/forms/public/with-dynamic-options.test.ts — Tests for with-dynamic-options: gives a section-sourced dropdown the names typed so far as its choices; other questions unchanged.
src/server/forms/public/with-dynamic-options.ts — Gives a section-sourced dropdown the names typed so far as its choices; other questions unchanged
src/server/mcp/error-message-for-agent.test.ts — Tests
src/server/mcp/validation-message-for-agent.ts — Builds the agent's field-by-field message
src/server/forms/public/submit-token-from-form.ts — Reads the hidden "submit" token from a posted public form
src/server/forms/choice-count-message.test.ts — Test for the two-choices rule on choice questions
src/server/forms/choice-count-message.ts — The message for a Single or Multiple choice question with fewer than two choices, or null
src/server/forms/submission-id-for-token.ts — Derives a deterministic submission id from a one-time submit token
src/server/forms/list-forms.test.ts — Test that counts use groupBy
src/server/forms/validate-field-answer.test.ts — Unit tests for ID-number form answers
src/server/forms/is-nric-fin-label.ts — True when a field label asks specifically for an NRIC or FIN, not a passport
src/server/forms/validate-field-answer-nric.test.ts — Tests for NRIC/FIN versus passport and generic ID labels
src/server/backups/classify-backup-migration.ts — Classifies a backup's migration as same, older, newer or unknown
src/server/backups/describe-backup-migration.ts — Preview line for the backup's migration
src/server/backups/read-applied-migrations.ts — Names of all applied Prisma migrations
src/server/backups/refuse-backup-migration.ts — Refuses newer or unknown migrations with a message
src/server/esigning/public/notify-completion.test.ts — Tests that one bad address doesn't drop the rest, attaching or linking by size, the missing sender and that each outcome is recorded once
src/server/esigning/public/reject-blank-signature.test.ts — Tests for the blank-signature check.
src/server/esigning/public/reject-blank-signature.ts — Refuses a signature PNG with almost no ink.
src/server/esigning/public/build-certificate-input.test.ts — Tests restricted names withheld with hashes kept, the expiry reminder listed with mail outcomes and failed file runs left out, a failed invitation never read as sent, and the verification address; a CC person with no name is "CC"
src/server/esigning/public/lost-completion-claim.ts — Error that rolls back the filing when the completion claim is lost
src/server/esigning/public/notify-completion-certificate.test.ts — Tests that everyone gets the certificate with the documents they may see, the check button, and no greeting by part of an address
src/server/esigning/public/restricted-document-label.ts — Neutral label for a signers-only document
src/server/esigning/with-send-guard.ts — In-process guard against two parallel mail sends for the same envelope or signer
src/server/esigning/envelope-sort-keys.ts — the envelope list columns that sort it
src/server/esigning/sort-envelope-ids.ts — the ids of one page of envelopes in a column sort order
src/server/esigning/shown-expiry.ts — The expiry the list shows and sorts by: none for a completed, declined or voided envelope
src/server/esigning/load-envelope-page.ts — one page of envelope rows, newest first or in a column sort order
src/server/admin-identity/check-agent-member-change.ts — raw-client check that an agent member change is not on the token creator, the last Admin or an MCP-granted role
src/server/billing/date-rules.test.ts — Test for the billing defer date and reversed date range rules
src/server/billing/describe-occurrence-for-agent.ts — reads a billing occurrence for an agent proposal: status, expected day and label
src/server/communication/resolve-client-email-recipients.ts — resolves contact ids to live email addresses on the server, all or nothing
src/server/communication/send-client-email.ts — emails chosen contacts of one live company and logs the communication
src/server/communication/sent-at-date.ts — The moment a sent-at text names (Singapore time when it has no offset), and the pattern a moment must match
src/server/communication/sent-at-message.ts — What to say about a bad sent-at: "Enter a time like 14:30." when the date is real, else a date-and-time hint
src/server/communication/sent-at-schema.ts — Zod schema for when a communication happened: local moment as Singapore time, or a full date-time, never free text
src/server/communication/sent-at-schema.test.ts — Tests for sentAtSchema
src/server/communication/remove-communication.ts — removes a communication logged by hand, with an audit entry
src/server/communication/update-communication.ts — edits a communication logged by hand, with an audit entry
src/server/communication/communication-audit-snapshot.ts — what the audit keeps of a logged communication (who, when, channel, subject, notes length and hash)
src/server/communication/is-manual-communication.ts — true for a call, meeting or note logged by hand (the only editable kind)
src/server/communication/update-communication.test.ts — Tests that editing a call keeps the logged time unless it was moved by a minute or more.
src/server/intake/appliers/agency-field-keys.ts — field keys of the delete, workspace setting and backup agent proposals
src/server/intake/appliers/apply-billing-change.ts — applies an accepted billing proposal as the approver, after the permission and unchanged-row checks
src/server/intake/appliers/apply-member-change.ts — applies an accepted team-member proposal as the approver, re-checking the agent rules
src/server/intake/appliers/apply-record-delete.ts — moves the proposed record to the recycle bin as the approver (soft delete only)
src/server/intake/appliers/apply-start-backup.ts — starts a backup as the approver and fails loudly when the backup fails
src/server/intake/appliers/apply-workspace-setting.ts — saves an approved workspace setting from the allowlist, refusing a moved value
src/server/intake/appliers/assert-approver-may.ts — checks the approver holds the permission the change itself needs, not only intake:approve
src/server/intake/appliers/assert-occurrence-unchanged.ts — refuses a billing proposal when the occurrence moved since it was made
src/server/intake/appliers/billing-change-applier.ts — applier for agent billing proposals (quantity, defer, reopen, waive)
src/server/intake/appliers/billing-field-keys.ts — field keys of the billing agent proposals
src/server/intake/appliers/member-change-applier.ts — applier for agent team-member proposals
src/server/intake/appliers/member-field-keys.ts — field keys of the team-member agent proposals
src/server/intake/appliers/record-delete-applier.ts — applier for agent delete (recycle bin) proposals
src/server/intake/appliers/record-delete-kinds.ts — the record kinds an agent may propose moving to the recycle bin
src/server/intake/appliers/setting-value-schema.ts — the validation each allowed setting value must pass
src/server/intake/appliers/start-backup-applier.ts — applier for agent start-backup proposals
src/server/intake/appliers/workspace-setting-applier.ts — applier for agent workspace setting proposals; claims every setting.* key
src/server/intake/appliers/workspace-setting-value.ts — reads the current value of one allowed setting as text
src/server/intake/appliers/write-workspace-setting.ts — saves one allowed setting through its settings service as the approver
src/server/mcp/act/idempotency-key.ts — zod schema of the idempotency key on act tools
src/server/mcp/act/run-act.ts — runs an act tool with agentAct set and its idempotency receipt
src/server/mcp/act/args-digest.ts — SHA-256 of an act call's canonical arguments (without the key), stored on the receipt
src/server/mcp/act/run-with-receipt.ts — runs an act call at most once per token, tool and key and arguments, replaying the stored outcome
src/server/mcp/delete-record-label.ts — looks up the live record a delete proposal points at, with its label and company
src/server/mcp/no-restore-reach.test.ts — import-graph test: no restore or purge module is reachable from the tool or applier registries
src/server/mcp/tools/change-member-role-proposal.ts — MCP tool change_member_role_proposal: proposes a new role for a member
src/server/mcp/tools/defer-occurrence-proposal.ts — MCP tool defer_occurrence_proposal: proposes a later expected date for a billing occurrence
src/server/mcp/tools/delete-record-proposal.ts — MCP tool delete_record_proposal: proposes moving a record to the recycle bin
src/server/mcp/tools/enter-quantity-proposal.ts — MCP tool enter_quantity_proposal: proposes the quantity of a tiered billing occurrence
src/server/mcp/tools/invite-member-proposal.ts — MCP tool invite_member_proposal: proposes inviting a person with a role
src/server/mcp/tools/mark-occurrences-billed.ts — MCP act tool mark_occurrences_billed: marks open billing occurrences billed directly
src/server/mcp/tools/reactivate-member-proposal.ts — MCP tool reactivate_member_proposal: proposes lifting a member suspension
src/server/mcp/tools/remind-form-draft.ts — MCP act tool remind_form_draft: emails the resume link of a saved form draft; says maybeSent when the mail may have gone out
src/server/mcp/tools/remind-signers.ts — MCP act tool remind_signers: emails the signers still waiting on an envelope
src/server/mcp/tools/reopen-occurrence-proposal.ts — MCP tool reopen_occurrence_proposal: proposes reopening a billed or waived occurrence
src/server/mcp/tools/send-client-email.ts — MCP act tool send_client_email: emails contacts on file for a company directly
src/server/mcp/tools/send-document-request.ts — MCP act tool send_document_request: creates and mails a document request directly; lists maybeSentContactIds when a mail may have gone out
src/server/mcp/tools/send-request-reminder.ts — MCP act tool send_request_reminder: sends a reminder for a document request now
src/server/mcp/tools/start-backup-proposal.ts — MCP tool start_backup_proposal: proposes a workspace backup (never a restore)
src/server/mcp/tools/suspend-member-proposal.ts — MCP tool suspend_member_proposal: proposes suspending a member
src/server/mcp/tools/waive-occurrence-proposal.ts — MCP tool waive_occurrence_proposal: proposes waiving a billing occurrence with a reason
src/server/mcp/tools/workspace-setting-proposal.ts — MCP tool workspace_setting_proposal: proposes one of three allowed workspace settings
src/server/requests/send-manual-request-reminder.ts — sends a hand-triggered reminder for a document request, once per 24 hours
src/server/deadlines/build-deadline-where.test.ts — unit tests for the Overdue, To be confirmed, Pending filing, Date to check and No owner filters
src/server/deadlines/deadline-sort-keys.ts — The columns of the Deadlines table that sort it (table column keys, so also the ?sort= values)
src/server/deadlines/deadline-sort-value.test.ts — Tests for deadline-sort-value
src/server/deadlines/deadline-sort-value.ts — What a deadline row sorts on under a column key
src/server/deadlines/deadline-db-order.test.ts — Tests for deadline-db-order
src/server/deadlines/deadline-db-order.ts — The database order for a sort on a real column: due date, period and the filing (rule code)
src/server/deadlines/list-deadlines.test.ts — Tests for list-deadlines
src/server/companies/assert-shareholder-total.ts — Refuses a shareholder save that would take current holdings past 100 %
src/server/companies/company-fields.test.ts — Test for the SSIC code and company name limits
src/server/companies/shareholder-percentage.test.ts — Shareholder percentage must be 0 to 100
src/server/fx/manual-rate-schema.test.ts — Manual rate field messages (currency, rate above zero, letters)
src/server/agreements/agreement-date-messages.test.ts — Agreement date messages: empty says what is missing, an impossible date shows an example
src/server/agreements/day-of.ts — A day field for agreements: blank says what is missing, an impossible day gives the shared message
src/server/agreements/may-start-agreement.ts — Whether this person may start a service agreement in Money
src/server/calendar/holiday-messages.test.ts — Tests: a blank or made-up holiday date gets one plain message
src/server/client-services/assign-year.test.ts — First year of assessment must be four digits
src/server/client-services/roster-search-where.ts — The services a search text matches: service name, company name or UEN
src/server/client-services/count-service-plan-effect.ts — The same count the regeneration script makes (scripts/deadlines/lib/count-plan-effect.ts), for the service panel
src/server/client-services/load-setup-service.ts — The service whose deadlines are being set up
src/server/client-services/preview-service-deadline-setup.ts — A dry run of setupServiceDeadlines for one active service: the same plan the real run builds, counted against what the service
src/server/client-services/service-setup-notes.test.ts — Tests for service-setup-notes
src/server/client-services/service-setup-notes.ts — The reasons a service may get fewer deadlines than expected, in plain words for the confirm dialog
src/server/client-services/service-sort-keys.ts — The columns of the Services table that sort it (the table's column keys, so also the ?sort= values)
src/server/client-services/set-service-owner.ts — Sets or clears the owner of the client a service belongs to (a service has no owner of its own: the "No owner" warning reads the
src/server/client-services/setup-service-deadlines.ts — Sets up the deadlines of one active service: gives it the deadline rules of its service type when it has none, adds the deadlines
src/server/client-services/plan-counts-match.test.ts — Tests for plan-counts-match
src/server/client-services/plan-counts-match.ts — True when a fresh preview holds the same counts as the ones the person confirmed, so the setup applies only the plan they saw
src/server/agreements/term-months.test.ts — Agreement term must be a positive whole number of months

## template files restore
src/server/migration-import/template-files/template-file-types.ts — Types for a template file reference, its outcome and run counts.
src/server/migration-import/template-files/collect-pin-assets.ts — Files behind pinned section references, nested pins included.
src/server/migration-import/template-files/collect-template-assets.ts — Every Word file a template or section record points at.
src/server/migration-import/template-files/collect-agreement-assets.ts — The Word files an agreement's copy of a scope of work names
src/server/migration-import/template-files/collect-replaced-copy-assets.ts — The Word files of a copy other wording replaced, which only its audit entry names
src/server/migration-import/template-files/is-template-asset-key.ts — True for a key inside the workspace template folders.
src/server/migration-import/template-files/copy-template-asset.ts — Copies one template file to its recorded key if missing and matching.
src/server/migration-import/template-files/copy-template-assets.ts — Copies a set of template files once each and counts the outcomes.
src/server/migration-import/template-files/backup-workspaces-note.ts — The note line that keeps the backup's workspace ids (no names)
src/server/migration-import/template-files/describe-template-file-counts.ts — One plain-English sentence for template file counts.
src/server/migration-import/template-files/template-files-restore-result.ts — Result type of a template files restore.
src/server/migration-import/template-files/restore-workspace-template-files.ts — Restores missing template files of one imported workspace, also those only an older version or an agreement names.
src/server/migration-import/template-files/restore-template-files.ts — Opens the backup and restores template files for workspaces the person administers.
src/server/migration-import/template-files/template-files-note.ts — Prefix of the template files line on the import card.
src/server/migration-import/template-files/record-template-files-note.ts — Shows the restore outcome on the import card.
src/server/migration-import/template-files/run-template-files-restore.ts — Runs the restore in the background, audits it and frees the lock.
src/server/migration-import/template-files/start-template-files-restore.ts — Admin-only start of the template files restore.

## template files in backups

## template files follow-ups
src/server/backups/missing-template-files-warning.ts — Warning when template files were left out of a backup.
src/server/migration-import/template-files/clear-stale-template-files-notes.ts — Marks a restore left running by a crash as interrupted.
src/server/migration-import/template-files/no-workspace-data-note.test.ts — Tests for that note
src/server/migration-import/template-files/no-workspace-data-note.ts — The note when a template-file restore runs in a workspace the backup does not hold
src/server/migration-import/template-files/read-backup-workspace-ids.ts — Reads those workspace ids back from the run notes
src/server/migration-import/template-files/switchable-backup-workspaces.ts — Names of the backup workspaces the person can switch to
src/server/companies/company-list-select.ts — The company fields a list row needs, and their type
src/server/companies/company-sort-keys.ts — The companies list columns that sort it, and the schema for the sort input
src/server/companies/company-sort-value.ts — What a company list row sorts on under a column key
src/server/companies/to-company-list-row.ts — One company list row from the stored company, owner name and address
src/server/contacts/contact-sort-keys.ts — The contacts list columns that sort it, and the schema for the sort input
src/server/contacts/contact-sort-value.ts — What a contact sorts on under a column key
src/server/companies/load-company-list-lookups.ts — Owner names, registered-office addresses and officers in office for some companies of a list, as the function that makes their list rows
src/server/companies/whole-number-saying.test.ts — Checks paid-up capital and issued shares ask for each other by name, , the UEN message describes the format, and the paid-up amount says what an amount looks like
src/server/companies/whole-number-saying.ts — A whole number (cents, a share count) read as a BigInt, with its own messages when left blank or not a number
src/server/contacts/contact-list-select.ts — The contact fields a list row needs (never the encrypted ID number)

## src/server/forms
src/server/forms/answer-plain-text.ts — A typed or chosen text answer as shown: days and stored codes in words
src/server/forms/answer-row-text.ts — One entry of a repeating group as readable text
src/server/forms/assert-choices-mappable.ts — Refuses a record mapping while a choice's stored value differs from its wording
src/server/forms/assert-choices-mappable.test.ts — Test: an Other box refuses a record mapping except on a dropdown; a differing code is refused everywhere
src/server/forms/assert-rows-current.ts — Refuses a save from a question panel opened before the choices changed, instead of putting a stored value on the wrong wording
src/server/forms/assert-rows-current.test.ts — Test: rows find their stored value, a moved or removed one is refused, an older panel passes
src/server/forms/assert-list-current.ts — Refuses a save when the stored list of choices is no longer the one the panel opened with
src/server/forms/assert-list-current.test.ts — Test: the list it opened with passes; a gained, lost or reordered choice is refused
src/server/forms/assert-form-title-free.ts — Refuses a form name another form already has
src/server/forms/attachment-names.test.ts — test for the attachment names
src/server/forms/attachment-names.ts — Names a response's attached files after their question, numbering look-alikes
src/server/forms/choice-editor-label.ts — The text of one choice as one line of the builder's choices box
src/server/forms/drop-off-locked-picks.ts — The answers without any always-ticked choice that is not on offer, so a rule waiting for it is judged as the page judges it
src/server/forms/classify-field-options.test.ts — Tests the reason code for each stored options shape
src/server/forms/classify-field-options.ts — Reason code for the state of a question's stored options
src/server/forms/given-company-name.test.ts — test for the typed company name
src/server/forms/given-company-name.ts — The company name a respondent typed on a response not yet linked to a company
src/server/forms/has-answer.test.ts — Test: whether an answer holds something, a choice kept with Other text included, a section's blank entries not
src/server/forms/has-unsupported-condition.test.ts — Test: both imported rule shapes pass; malformed, unknown-operator and missing-question rules are flagged
src/server/forms/has-unsupported-condition.ts — True when a stored show or hide rule cannot be checked
src/server/forms/is-answer-required.ts — Whether a question can be required of a client (never a read-only or hidden one, an imported list question, or a choice question with no choices)
src/server/forms/layout-width.test.ts — Test: the six widths, anything else reads as full width
src/server/forms/layout-width.ts — The six question widths (25 to 100) and a reader that falls back to full width
src/server/forms/save-form-field.ts — Saves the whole question panel as one checked change: wording, setup, key, type, rule, choices, mapping and list, rules and answer type; a rule stores the choice's value; also the width and new-row flag (a page break may have no label)
src/server/contacts/apply-primary-contact-detail.ts — sets, changes, promotes or removes a contact's main email or phone inside a transaction
src/server/contacts/save-contact-form.ts — saves the contact edit form (fields, main email and phone) in one transaction
src/server/contacts/update-contact-in-tx.ts — the contact update, inside a transaction the caller holds
src/server/contacts/contact-change-text.test.ts — Checks the contact audit line lists only real changes as "Name: old → new" and never the ID number
src/server/contacts/contact-change-text.ts — The "Name: old → new; Nationality: …" text for a contact's audit line
src/server/contacts/apply-contact-purposes.ts — Ticks and unticks Finance/HR on the contact's main email and phone when the Edit contact form toggles them (a main detail changed by the same save gets every tick), with audit
src/server/contacts/apply-contact-purposes.test.ts — Tests ticking and unticking Finance and HR on the main email and phone, and ticks on a changed main detail.
src/server/contacts/save-contact-form.test.ts — Tests that a wrong NRIC or FIN is flagged on the first save of the edit form, once.
src/server/contacts/update-contact-in-tx.test.ts — Tests that the contact audit line says the ID number changed only when a different number was saved.
## word template extras (per-person answers, agreement slots, restore Word files)
src/server/generation/agreement/agreement-entity-items.ts — The companies of an agreement as the items of a "repeat.agreementEntities" section: name and UEN from the agreement, and the company's type and registered address from its record (blank when it has none).
src/server/generation/agreement/agreement-fee-text.ts — What a fee line prints in an engagement letter: "S$1,500.00 per month", "Included" for a fee included at no charge, or the quantity tiers for a postpaid fee priced by quantity.
src/server/generation/agreement/agreement-service-html.ts — The scope-of-work wording of one service with its own values filled in ({{service.variantName}}, {{service.startDate}}, {{service.fields.<name>}} and so on), as safe HTML. A value that is missing stays visible as its {{name}}.
src/server/generation/agreement/load-oak-doc-agreement.ts — The agreement an engagement letter (a generated document) was drafted for: the companies it covers, and each service with its scope-of-work wording and fees, in the order drafted. A company is known by its company id.
src/server/generation/person-answers/load-person-questions.ts — Every people list and single picker in the chosen Word templates, with who can be picked per company
src/server/generation/person-answers/load-template-person-fields.ts — What each Word template asks about people: questions, lists and list names
src/server/generation/person-answers/person-answers-schema.ts — What was typed for each person's questions: section tag, person key, field key, then the text.
src/server/generation/person-answers/person-question-types.ts — Types: a people list, its questions and who can be picked
src/server/generation/read-imported-word-file.ts — The Word file an Oakcloud generated document was imported with (metadata.oakDocGenerated), read from the document's own folder in storage and used only when it matches the recorded checksum and size.
src/server/migration-import/template-files/collect-generated-assets.ts — The Word file a generated document's record points at (metadata.oakDocGenerated, as Oakcloud wrote it), tied to the document so the file can only be restored into that document's own folder.
src/server/migration-import/template-files/is-generated-asset-key.ts — A generated document's Word file may only live in that document's own folder in its own workspace ("<workspace>/generated-documents/<document id>/oakdoc/<name>.docx"), so a crafted record cannot write anywhere else.
src/server/migration-import/template-files/is-plain-asset-key.ts — True when a storage key is a plain relative path: no absolute path, "..", backslash, NUL, percent-encoded character, empty or "." part.
src/server/generation/is-imported-word-document.ts — True for a document imported from Oakcloud as a Word file that has not been edited since.
src/server/generation/asked-field-keys.ts — The keys a template asks a person for
src/server/generation/load-oak-doc-items.ts — The people a Word template's sections and single pickers print, with picks applied
src/server/generation/load-print-data.ts — An app-made document's data twice: masked to store, full ID numbers to print
src/server/generation/document-letter-rule.ts — How the fonts and sizes of a stored page print: by its mark, or as before when it holds older sizes
src/server/generation/edited-document-html.ts — The page of a document whose text was edited, with the font, spacing and size rule it had
src/server/generation/agreement/letter-field-values.ts — The fields of an engagement letter nobody is asked for: who makes it, and its agreement's dates and term
src/server/generation/agreement/load-agreement-people.ts — The signers and authorised representatives of a letter's agreement, in the order chosen there
src/server/generation/agreement/load-letter-agreement.ts — The agreement an Oakportal template prints; refuses a document without one
src/server/generation/agreement/pick-agreement.ts — Which of the company's agreements a document is for: the chosen one, else the only one, else why there is none
src/server/generation/agreement/with-chosen-agreement.ts — The typed values of a document with the dates and term of its agreement
src/server/generation/agreement/load-agreed-values.ts — What an agreement gives a document by itself, by field, whatever was typed instead
src/server/generation/agreement/silent-date-need.ts — What to look at in a draft without live fields that prints an effective date its agreement does not give
src/server/generation/agreement/load-effective-dates.ts — What can give each of many documents its effective date, read together
src/server/generation/agreement/agreement-date-texts.ts — An agreement's own effective date and its day of activation, as they print
src/server/generation/agreement/silent-date-need.test.ts — Test: a Word file is asked about only when it has the field, a text only when it shows the day
src/server/generation/agreement/chosen-agreements.ts — The answers for each document with the agreement it is made for
src/server/generation/agreement/find-agreement-id.ts — The agreement of a document: the chosen one, else the one its letter belongs to
src/server/generation/agreement/read-item-agreement.ts — The agreement a batch item was started with
src/server/generation/agreement/list-agreement-documents.ts — The documents made for an agreement in Generate documents: which are its letters, and where each stands
src/server/generation/person-answers/find-templates-asking-people.ts — Templates whose Word file asks for answers about each person that only a person can give.
src/server/migration-import/template-files/entry-key.ts — What makes one restore entry: the file's key and the document it belongs to.

## src/server/updates
src/server/updates/check-updates-now.ts — Service: runs "Check now" for someone with the Workspace settings permission
src/server/updates/get-update-status.ts — Service: the saved update answer for the About page, with whether this person may check now
src/server/updates/update-permissions.test.ts — Tests: Check now needs the permission, the About status and the bell notice
src/server/migration-import/upload/is-same-origin-request.bugs.test.ts — Property tests for the same-origin rule with and without Sec-Fetch-Site (fixed bug)
src/server/templates/partial-reference-name.bugs.test.ts — Property tests for section reference names: charset, length, no-Latin names (fixed bugs)
src/server/templates/load-template-field-specs.ts — The values a template asks for, with their types, for the Field types card
src/server/templates/save-template-field-types.ts — Saves field types on a template: permission, audit entry, new version kept; refuses when the page is out of date
src/server/templates/prints-directors-fees.ts — Whether a template prints directors' fees, so it may name its year question
src/server/forms/apply-field-key-rename.ts — Inside a transaction: renames a question key and every rule, date, template and setting that names it
src/server/forms/assert-condition-order-not-worse.test.ts — Test: assertConditionOrderNotWorse
src/server/forms/assert-condition-order-not-worse.ts — A reorder or move is refused only when it newly breaks a question's condition
src/server/forms/assert-field-key-change.test.ts — Test: assertFieldKeyChange
src/server/forms/assert-field-key-change.ts — Refuses a new answer key that is malformed, already used by another question, or changed while answers are stored under the current key
src/server/forms/assert-field-type-change.test.ts — Test: assertFieldTypeChange
src/server/forms/assert-field-type-change.ts — Refuses a type change the stored answers cannot follow, or one that breaks a record mapping
src/server/forms/assert-setup-allowed.ts — Checks a new answer key and a new type against the form: a key may not be taken, and neither may change once answers are stored
src/server/forms/build-field-setup-data.test.ts — Test: buildFieldSetupData
src/server/forms/build-field-setup-data.ts — Turns a question setup patch into column writes: cleans HTML, checks addresses, writes the help-text switch (tooltipEnabled) explicitly, merges validation
src/server/forms/compatible-field-types.test.ts — Test: compatibleFieldTypes
src/server/forms/compatible-field-types.ts — The types a question may change to without losing or reshaping stored answers
src/server/forms/delete-form.ts — Moves an archived form to the recycle bin
src/server/forms/describe-settings-change.test.ts — Test: describeSettingsChange
src/server/forms/describe-settings-change.ts — The one-line audit sentence for a settings save
src/server/forms/duplicate-form-field-schema.ts — Input check for duplicating a question
src/server/forms/duplicate-form-field.ts — Copies a question and puts the copy right below the original
src/server/forms/duplicate-form-schema.ts — Input check for duplicating a form
src/server/forms/duplicate-form.ts — Makes a draft copy of a live form under "<name> (copy)"
src/server/forms/field-setup-patch-schema.test.ts — Test: fieldSetupPatchSchema
src/server/forms/field-setup-patch-schema.ts — The question setup the builder saves
src/server/forms/file-name-variables.test.ts — Test: FILE_NAME_VARIABLES
src/server/forms/file-name-variables.ts — The names a file name template may use for a response and for an uploaded file, with plain descriptions
src/server/forms/find-publishable-choice-problems.test.ts — Test: findPublishableChoiceProblems
src/server/forms/find-publishable-choice-problems.ts — The choice problems that stop publishing: duplicate stored values and rules on a nested choice
src/server/forms/form-ref-schema.ts — Input check for a service that takes only a form id
src/server/forms/has-stored-answers.ts — True when the form has any response or saved draft
src/server/forms/is-nric-fin-label.bugs.test.ts — Property tests that only whole-word NRIC/FIN/IC labels get the check letter (fixed bugs)
src/server/forms/is-page-boundary.ts — A page break that starts a page, not a repeat-group marker or a divider line
src/server/forms/list-publish-readiness.test.ts — Test: listPublishReadiness
src/server/forms/list-publish-readiness.ts — What stands between a form and publishing, for the builder's readiness card and the publish check
src/server/forms/match-stored-value.ts — Finds the stored choice a posted answer means
src/server/forms/merge-edited-choices.test.ts — Tests merging edited choice lines and matching stored values
src/server/forms/merge-edited-choices.ts — Turns the builder's choice lines into stored choices, keeping unchanged entries and reworded values
src/server/forms/next-copy-title.test.ts — Test: nextCopyTitle
src/server/forms/next-copy-title.ts — The name for a copy of a form: "T (copy)", then "T (copy 2)", "T (copy 3)" and so on, the first one not already taken
src/server/forms/order-keys-by-form.test.ts — Test: orderKeysByForm
src/server/forms/order-keys-by-form.ts — Puts answer keys in the order of the form's questions
src/server/forms/plain-label.test.ts — Test: plainLabel
src/server/forms/plain-label.ts — A question label as plain text: every tag goes (and the text inside script or style), entities are decoded once, runs of spaces collapse, and an empty result gives
src/server/forms/prepare-field-condition.ts — Checks the rule a save sends and returns what to store
src/server/forms/prepare-field-label.ts — The label to store
src/server/forms/readiness-types.ts — What the publish check and the builder's readiness card show
src/server/forms/refill-respondent-names.ts — sets the respondent name again on a form's responses and saved drafts, with one audit row
src/server/forms/rewrite-field-key-references.test.ts — Test: rewriteFieldKeyReferences
src/server/forms/rewrite-field-key-references.ts — Renames an answer key inside a question's rule, option rules, date keys and upload name template
src/server/forms/rewrite-settings-key-references.test.ts — Test: rewriteSettingsKeyReferences
src/server/forms/rewrite-settings-key-references.ts — Renames an answer key wherever the form settings name it: the response table (summary keys, column order and widths), the PDF file name template, and the per-field
src/server/forms/save-form-settings.ts — Saves a settings patch (see formSettingsPatchSchema) and returns the form, or null when nothing changed (no write, no audit)
src/server/forms/set-field-validation-schema.ts — Input check for the upload file name template save (the only key allowed)
src/server/forms/set-field-validation.ts — Changes the upload file name template of an upload question
src/server/forms/set-summary-key.test.ts — Test: setSummaryKey
src/server/forms/set-summary-key.ts — Adds or removes a question's key in the response table's summary list; an added key goes at the end and the stored order is kept
src/server/forms/stored-choice-answers.test.ts — Tests validating, showing and requiring answers to stored choices
src/server/forms/find-respondent-email.test.ts — Tests for find-respondent-email
src/server/forms/list-forms-needing-attention.ts — The live forms with at least one reason to look: unresolved AI warnings on live responses, or published with no questions
src/server/esigning/effective-envelope-status.bugs.test.ts — Property test that only live overdue envelopes read Expired (fixed bugs)
src/server/vault/financial/financial-totals.bugs.test.ts — Property tests for the totals check and for restoring masked ID tokens on save (fixed bugs)
src/server/esigning/public/certificate-events.bugs.test.ts — Property tests for certificate lines: no staff IP, correct folding (fixed bugs)
src/server/esigning/public/signature.bugs.test.ts — Property tests for blank-signature refusal and the signature PNG check (fixed bugs)
src/server/esigning/public/download-ttl.ts — How long completion download links work
src/server/billing/billing.regressions.test.ts — Property tests for the duplicate-charge repair plan and the Defer date
src/server/tasks/tasks.regressions.test.ts — Property tests for Resume status, Ask Score polling, session length and stale search

## SharePoint (Phase 9.3)
src/server/sharepoint/picker/picker-company-id.ts — pickerCompanyId(): the company whose folder the picker may browse (a saved envelope's own company, never the browser's)
src/server/esigning/assert-not-already-picked.ts — a SharePoint file can be in an envelope once
src/server/esigning/mail/mail-types.ts — The text and HTML of one e-signing mail, the sender it names and the input of a link mail
src/server/esigning/mail/render-esign-mail.ts — The one frame of every e-signing mail (accent bar, card, signature, footer with the firm; the completion mail adds a firm band, document list and certificate panel): text and inline-styled HTML from the same parts, escaped, with no remote resources
src/server/esigning/mail/build-invitation-mail.ts — The invitation to sign, keeping staff's own subject and message
src/server/esigning/mail/build-your-turn-mail.ts — Tells the next signer it is their turn, keeping staff's own subject and message
src/server/esigning/mail/build-reminder-mail.ts — The reminder to sign, the same for manual and automatic reminders
src/server/esigning/mail/build-last-reminder-mail.ts — The last reminder before a signing link expires
src/server/esigning/mail/build-completion-mail.ts — The completion notice naming its attached files, or with download links (or whom to ask; the sender is pointed to the envelope page) when they are too large to attach
src/server/esigning/mail/completion-mail-design.test.ts — Tests the completion email's layout and that its text part is unchanged
src/server/esigning/mail/other-mails-unchanged.test.ts — Pins the other e-signing mails byte for byte
src/server/esigning/mail/__snapshots__/other-mails-unchanged.test.ts.snap — The other e-signing mails as they are sent (generated by the test beside it)
src/server/esigning/mail/build-declined-mail.ts — Tells the sender that a signer declined, with the reason
src/server/esigning/mail/build-access-code-mail.ts — The one-time code mail of a signing link
src/server/esigning/mail/build-access-code-mail.test.ts — Tests the one-time code mail
src/server/esigning/mail/load-mail-sender.ts — The sender and firm names for the wording of an envelope's mails; never throws
src/server/esigning/mail/sender-person-of.ts — The sender as someone a completion copy can be mailed to (an active member with an address), else null
src/server/esigning/mail/load-envelope-sender.ts — The one answer to who sent an envelope (the person on its SENT event, else its creator), only while still active, and the firm's name
src/server/esigning/mail/esign-mail.test.ts — Tests for the e-signing mail builders and layout: wording, headings, colours, escaping, deadline, forward warning and no remote content
src/server/esigning/find-email-problems.ts — The "needs an email address" rules, shared by the send check and the wizard
src/server/esigning/find-own-signer.ts — The one signer row whose email is the person's account email
src/server/esigning/find-own-signer.test.ts — Tests that match
src/server/esigning/reminder-eligibility.ts — Who a manual reminder emails and who it skips, with the reason and next time
src/server/esigning/reminder-eligibility.test.ts — Tests for who a reminder emails and skips
src/server/esigning/preview-reminders.ts — Read-only preview of who a reminder would email (and who would get the invitation) and skip
src/server/esigning/preview-row-reminder.ts — Read-only answer for the list's Remind dialog on any open envelope: who gets an email, who does not and why, whose link can be copied
src/server/esigning/build-outbound-plan.ts — What each person on an envelope receives and when, one row per address and the sender always listed, decided by the sending rules
src/server/esigning/build-outbound-plan.test.ts — Tests for who gets what on an envelope
src/server/esigning/brand-colors.ts — The app's light-theme token colours and the firm's brand green, for the certificate PDF and e-signing mails (which cannot read CSS variables)
src/server/esigning/brand-colors.test.ts — Tests that the colours match the app tokens
src/server/esigning/unnamed-cc.ts — Whether a CC person has no real name (the stored name is just the part of the email before "@")
src/server/esigning/unnamed-cc.test.ts — Tests which CC people count as having no name
src/server/esigning/write-esign-samples.test.ts — Writes sample certificate PDFs, a stamped signed page, e-signing mails and a phone and dark review page (off unless SAMPLES_DIR is set)
src/server/esigning/load-signing-mail-kinds.ts — For each signer, whether their next link mail is a reminder, the invitation or "your turn"
src/server/esigning/build-signing-link-mail.ts — Builds the invitation, "your turn" or reminder that carries a signer's link
src/server/esigning/public/is-shared-link.ts — Whether a "sent" event records a link staff share themselves
src/server/esigning/email-has-reached.ts — Whether an email with the link is known to have reached a signer's current address, from their events
src/server/esigning/email-has-reached.test.ts — Tests which events count as an email that reached the signer
src/server/esigning/signed-copy-name.ts — The file name of a completed envelope's document: "(signed)", or "(sent for reading)" when nobody signed on it
src/server/esigning/plain-document-title.ts — A document's title from its file name, without ".pdf" and an old "(sent for reading)" mark
src/server/esigning/assert-company-not-deleted.ts — Stops a send for a deleted company and holds the company's row until the send is saved
src/server/esigning/signed-copy-name.test.ts — Tests "(signed)" and "(sent for reading)"
src/server/esigning/certificate-file-name.ts — The file name of the certificate of completion
src/server/esigning/mail/sender-label.ts — How a mail names who sent it, from the sender and firm names that are known
src/server/esigning/mail/load-mail-sender.test.ts — Tests the sender and firm names, blank or unreadable
src/server/esigning/public/completion-preview-matches.test.ts — Tests the review step names who the completion mail goes to, and whether files are linked, as sending does
src/server/esigning/public/draw-signature-id.invariants.test.ts — Tests: the ID printed under a signature
src/server/esigning/public/draw-signature-id.ts — Prints the ID of a signature under it, in the signature's own box and clear of the words and lines of the page (marks), and returns the part of the box that is left for the signature above it
src/server/esigning/public/drawn-lines.ts — The lines a page draws (a rule to sign on, the border of a table), each as its four corners in the page's own space, from the drawing steps pdf.js lists
src/server/esigning/public/find-free-line.ts — Where a line of this size can stand in the box without touching a word or a line of the page (marks): as low as it can, in the middle before the sides
src/server/esigning/public/is-signature-id.ts — Whether a typed ID has the form of a signature's (SIG-XXXX-XXXX)
src/server/esigning/public/read-page-marks.ts — Where the words and the horizontal lines of these pages are, by page, as shares of the page as it is shown (top-left origin)
src/server/esigning/public/sign-envelope.ts — Signs for one person, in one transaction
src/server/esigning/public/multiply-matrix.ts — Two PDF transformations as one: n first, then m
src/server/esigning/load-outbound-plan.ts — Loads a draft for the review step's "who gets what" (the sender and the way mail leaves included), people in the order the completion mail loads them
src/server/esigning/build-completed-zip.ts — Zips a completed envelope's files under the names the page shows, certificate included
src/server/esigning/build-envelope-company-where.test.ts — Tests the Company search condition of the envelope list
src/server/esigning/build-envelope-company-where.ts — The envelope list's Company search: the company name contains the typed text; an envelope with no company never matches
src/server/esigning/completed-files.test.ts — Tests which files are listed, under which names
src/server/esigning/completed-files.ts — The downloadable files of a completed envelope: one per document (combined file first), certificate, imported packages; names made unique
src/server/esigning/current-artifact-version.ts — The artifact version to list, when some file has the envelope's current one
src/server/esigning/get-recipient-links.ts — Every waiting signer's link for staff to send by hand; audited without the links
src/server/esigning/load-completed-files.ts — Loads documents, artifacts and stored names and lists the downloadable files
src/server/esigning/finished-document-list.ts — What the list offers for a completed envelope: the finished files as the envelope page names them, originals where none exists
src/server/esigning/finished-document-list.test.ts — Tests which files the list offers for a completed envelope
src/server/esigning/load-finished-document-lists.ts — Swaps completed envelopes' listed originals for their finished files, two queries for the whole page
src/server/esigning/load-next-reminder.ts — When the daily job will next mail a signer of one envelope, by the same rule as the list (an unsent unlimited reminder stops the schedule)
src/server/esigning/picked-expiry-date.ts — 23:59 Singapore time on a picked day; impossible days refused
src/server/esigning/pin-signer.ts — pins a contact with an email as a quick signer, audited (needs esigning:create and contacts:read)
src/server/esigning/resolve-new-expiry.ts — The new expiry from a staff choice: later than the current one, in the future, within a year
src/server/esigning/schedule-audit-summary.ts — The audit line of a schedule change in plain words
src/server/esigning/sent-changes.ts — The changes made to an envelope after sending, and their plain words
src/server/esigning/set-envelope-schedule-schema.ts — Input of a schedule change
src/server/esigning/set-envelope-schedule.ts — Changes expiry and reminders of a live envelope; conditional on it still being live and unchanged; sends no mail
src/server/esigning/signers-ahead.test.ts — Tests who is ahead in each signing mode
src/server/esigning/signers-ahead.ts — Which open signers must sign before this one, by signing mode
src/server/esigning/start-sign-now.ts — Makes the single-use hand-off link for the person's own signer row, and audits it
src/server/esigning/unique-file-names.test.ts — Tests the numbering
src/server/esigning/unique-file-names.ts — Numbers repeated file names and removes path characters
src/server/esigning/waiting-for-text.test.ts — Tests the joining
src/server/esigning/waiting-for-text.ts — "Waiting for A, B and C"
src/server/sharepoint/clients-folder.ts — findClientsFolder(): the folder named in the clients folder setting
src/server/sharepoint/company-folder-types.ts — types: a folder choice and the candidates for a company, with the linked folder and whether the suggested name is taken
src/server/sharepoint/create-company-folder.ts — Service: makes the company's folder in the clients folder, or links the one there (companies:update, audited)
src/server/sharepoint/filing/cancel-generated-document-filings.ts — cancelGeneratedDocumentFilings(): in the reopen transaction, closes the document's unstarted, stuck or given-up filings as not needed (COMPLETED, filedAt empty); one with a saved file name or being uploaded stays
src/server/sharepoint/filing/count-unlisted-sharepoint-filings.ts — Service: how many open filings the status list leaves out (esigning:read)
src/server/sharepoint/filing/open-filing-where.ts — openFilingWhere(): the filings the status list is about, and how many it shows
src/server/sharepoint/filing/send-worn-out-filings-to-review.ts — sendWornOutFilingsToReview(): a filing whose worker died on every try goes to a person, with an audit entry
src/server/sharepoint/filing/close-stale-generated-filing.ts — closeStaleGeneratedFiling(): a filing of a generated document that is gone or at another revision is closed (or sent to review when a file may be uploaded), with an audit entry; "lost" when the row changed under it; used by the claim and Retry
src/server/sharepoint/filing/claim-filing-rows.ts — claimFilingRows(): takes due filings with a claimToken and a lease; a dead worker's filing is taken over after the lease (one with every try used goes to a person); stale ones are closed and skipped
src/server/sharepoint/filing/take-filing.ts — takeFiling(): takes one filing with a conditional update, closing it instead when its document was reopened
src/server/sharepoint/filing/file-signed-copy.ts — fileSignedCopy(): uploads one claimed filing, saving destination and name first so a retry never files twice; a file counts as its own only with the same QuickXorHash
src/server/sharepoint/filing/filing-audit-target.ts — filingAuditTarget(): the audit resource of a filing (the generated document, or the envelope)
src/server/sharepoint/filing/filing-backoff.ts — filingBackoffMs(): a minute doubled per try, at most an hour
src/server/sharepoint/filing/filing-file-name.ts — filingFileName(): the name a filing is first tried under (title.pdf, or title (signed).pdf)
src/server/sharepoint/filing/filing-folder-segments.ts — filingFolderSegments(): the folders below the company folder that a filing goes into
src/server/sharepoint/filing/filing-needs-review.ts — error: a filing that needs a person
src/server/sharepoint/filing/generated-file-name.ts — generatedFileName(): "Title.pdf" cut to leave room for a clash suffix
src/server/sharepoint/filing/get-document-filing.ts — Service: where a generated document stands in SharePoint (filed, waiting, needs a person, closed), from its filing rows (generation:read)
src/server/sharepoint/filing/is-network-failure.ts — isNetworkFailure(): a call that got no answer (time-out or lost connection), said in words and not logged as a bug
src/server/sharepoint/filing/list-envelope-filings.ts — Service: what became of one envelope's signed copies in SharePoint, from the filing rows, with closed-by-hand ones told apart, the linked folder's name, file link, time and whether Retry is allowed (esigning:read)
src/server/sharepoint/filing/is-person-matter.ts — isPersonMatter(): a Graph refusal waiting will not fix (4xx except 408, 423, 429)
src/server/sharepoint/filing/list-sharepoint-filings.ts — Service: the first 50 signed-copy and generated-document filings waiting, failed or needing a person, those needing a person first (esigning:read)
src/server/sharepoint/filing/plan-generated-document-filing.ts — planGeneratedDocumentFiling(): the filing row for a document being finalised (company folder › template route, else Generated documents › year); none and never an error when not filed
src/server/sharepoint/filing/plan-signed-copy-filings.ts — planSignedCopyFilings(): the filing rows for a completed envelope (company folder in the library now set up, or Ad hoc signing), none and never an error when SharePoint is off
src/server/sharepoint/filing/process-claimed-filing.ts — processClaimedFiling(): one claimed filing to COMPLETED or a recorded failure; writes only while it holds the claimToken
src/server/sharepoint/filing/read-filing-source.ts — readFilingSource(): the bytes a filing was queued for, a generated PDF or a signed copy
src/server/sharepoint/filing/read-generated-pdf.ts — readGeneratedPdf(): the stored PDF of a generated-document filing; a missing or changed file goes to review
src/server/sharepoint/filing/read-signed-copy.ts — readSignedCopy(): the issued PDF with the fingerprint recorded at queue time
src/server/sharepoint/filing/record-filing-failure.ts — recordFilingFailure(): retry with backoff, then FAILED_PERMANENT or REVIEW_REQUIRED after the limit
src/server/sharepoint/filing/relink-filing-folder.ts — relinkFilingFolder(): on Retry, the changes that point a filing at the company's folder link now, in the library now set up (and forget the old destination); a signed copy whose company has no link there goes to Ad hoc signing; nothing changes with no connection (SharePoint off)
src/server/sharepoint/filing/resolve-filing-destination.ts — resolveFilingDestination(): the folder to use; a signed copy whose company folder is deleted or in another library goes to Ad hoc signing, a generated document goes to a person
src/server/sharepoint/filing/resolve-sharepoint-filing.ts — Service: a person closes a stuck filing with a note (esigning:update, audited)
src/server/sharepoint/filing/retry-sharepoint-filing.ts — Service: queues a failed or stuck filing again, pointed at the company's folder link now (esigning:update, audited with the old and new folder, library and connection, and in words when it goes to Ad hoc signing; does not reroute with SharePoint off); refuses one marked as done; a filing of a reopened document is closed or sent to a person instead, and a lost race is a conflict
src/server/sharepoint/filing/run-sharepoint-filings.ts — runSharePointFilings(): one workspace's run of the filing job; takes one filing at a time, and none while SharePoint is off
src/server/sharepoint/filing/signed-copy-for-filing.ts — type: one signed PDF as the filing queue needs it
src/server/sharepoint/filing/signed-file-name.ts — signedFileName(): "<title> (signed).pdf"
src/server/sharepoint/filing/takeable-filing-where.ts — takeableFilingWhere(): the filings a worker may take now (waiting, due, or a dead worker's with tries left)
src/server/sharepoint/find-company-folder-candidates.ts — Service: folders in the clients folder that look like the company, best match first (companies:update)
src/server/sharepoint/refuse-on-sharepoint-failure.ts — refuseOnSharePointFailure(): turns a Graph refusal or a name problem into a plain ConflictError for a person
src/server/sharepoint/graph-failure-text.ts — graphFailureText(): plain words for a failed SharePoint call
src/server/sharepoint/link-company-folder.ts — Service: links a company to a folder inside the clients folder that is no other company's (companies:update, audited)
src/server/sharepoint/load-sharepoint-connector.ts — loadSharePointConnector(): the workspace's Microsoft 365 connector (enabled default, else the only enabled one) when SharePoint is switched on and it has a site, else null (never throws)
src/server/sharepoint/open-sharepoint-or-refuse.ts — openSharePointOrRefuse(): token and library, or a plain refusal for a person
src/server/sharepoint/open-sharepoint.ts — openSharePoint(): token, site, drive ID and clients folder of the connector
src/server/sharepoint/picker/folder-not-linked-error.ts — FolderNotLinkedError: the company has no SharePoint folder linked yet
src/server/sharepoint/picker/is-inside-root.ts — isInsideRoot(): item is the root or under it, by whole path segments
src/server/sharepoint/picker/item-path-of.ts — itemPathOf(): an item's decoded lower-case path
src/server/sharepoint/picker/list-picker-folder.ts — Service: one page of folders and PDFs in a folder under the picker's top, with its path (esigning:update)
src/server/sharepoint/picker/load-picker-root.ts — loadPickerRoot(): the folders the picker may browse (the clients folder, or a linked folder outside it) and where it starts
src/server/sharepoint/picker/picker-root.ts — type: the folder the picker may browse from, and where browsing starts
src/server/sharepoint/picker/read-picked-pdf.ts — readPickedPdf(): one picked PDF under the root, size checked before download
src/server/sharepoint/schemas.ts — Zod schemas for the SharePoint services, including the picker's folder, page and search
src/server/sharepoint/unlink-company-folder.ts — Service: forgets the company's folder; the folder is left alone (companies:update, audited)
src/server/sharepoint/verify-company-folder.ts — Service: checks the linked folder still exists and refreshes its name (companies:update, audited)
src/server/sharepoint/write-company-folder.ts — writeCompanyFolder(): stores the link with who checked it and the audit entry; one folder, one company
## src/server/mailbox-sync
src/server/mailbox-sync/address-of.ts — a Graph recipient's address, lower case, or null
src/server/mailbox-sync/clip-text.ts — text cut to a column length, or null when empty
src/server/mailbox-sync/date-of.ts — a Graph time text as a Date, or null
src/server/mailbox-sync/delta-start-path.test.ts — first delta request: kept fields only, received-time filter over the look-back
src/server/mailbox-sync/delta-start-path.ts — the first message-delta request of a round for one folder ($select, $filter receivedDateTime ge)
src/server/mailbox-sync/find-sent-communication.ts — the Communication row the app wrote when it sent a mail (same company, subject, time window, recipients) that still lacks copies, so the Sent Items copy is linked to it
src/server/mailbox-sync/folder-failure-text.test.ts — the failure text of a folder: Graph's status, none for the page limit
src/server/mailbox-sync/folder-failure-text.ts — the short plain text kept for a folder whose round failed
src/server/mailbox-sync/folder-outcome.ts — type: how one folder's round went (counts of this run, short error text, whether it stopped early)
src/server/mailbox-sync/is-expired-delta.test.ts — expired delta link detection: 410 and sync-state codes
src/server/mailbox-sync/is-expired-delta.ts — true when Graph says the saved delta place is no longer valid (410, syncStateNotFound)
src/server/mailbox-sync/is-own-value-error.ts — true when a database error came from the message's own values (too long, bad character), not from the connection
src/server/mailbox-sync/is-saved-link-refused.ts — true when Graph refuses a saved link with a plain 400 or 404
src/server/mailbox-sync/is-target-unchanged.ts — whether the connector, Read email and the mailbox are still what a running sync started with
src/server/mailbox-sync/load-address-book.ts — every email address on file for live companies and their live contacts, mapped to the companies holding it (mailbox address left out)
src/server/mailbox-sync/load-mailbox-target.ts — the workspace's Microsoft 365 connector as a sync target; null when Read email is off or no mailbox is set
src/server/mailbox-sync/mail-message.ts — types: a mail as the sync keeps it (no body) and a raw delta item
src/server/mailbox-sync/mailbox-status.ts — type: last sync time and outcome shown on the Communication page
src/server/mailbox-sync/mailbox-sync-constants.ts — mailbox sync constants: folders, selected fields, page size, system grants, column limits, sent-copy match window, fixed texts
src/server/mailbox-sync/mailbox-sync-message.ts — the plain sentence Sync now shows for a result (counts, emails left out and fixed texts only)
src/server/mailbox-sync/mailbox-sync-result.ts — type: result of a sync call (not configured, already running, done)
src/server/mailbox-sync/mailbox-target.ts — type: connector id, mailbox, look-back and app credentials of one workspace's sync
src/server/mailbox-sync/matched-company-ids.test.ts — matching: one company, two companies, mailbox itself, exact address
src/server/mailbox-sync/matched-company-ids.ts — the companies a mail belongs to by its From, To and Cc addresses
src/server/mailbox-sync/normalise-mail-message.test.ts — mail normalising: kept fields, case, removed items, over-long values, https links
src/server/mailbox-sync/normalise-mail-message.ts — a delta item as the sync keeps it; null for removed items or without an internet message id
src/server/mailbox-sync/read-folder-pages.ts — reads one folder's delta page by page, stores matched mail and saves the place after each page; checks the settings when a page arrives and again before saving, and stops when the mailbox settings changed or the saved place was reset; skips only a message whose own values cannot be stored, ends the round on any other error without saving that page's place
src/server/mailbox-sync/read-mailbox-status.ts — Service: last sync time and outcome (communication:read); a failure shows its own text, the left-out notes only when every folder finished
src/server/mailbox-sync/safe-web-link.ts — an Outlook link kept only when https and short enough
src/server/mailbox-sync/skipped-text.ts — the note kept when a round left out emails it could not save
src/server/mailbox-sync/store-mail-message.ts — writes a matched mail as one Communication and one MailboxMessageLink per company (once, however often seen; no body); the Sent Items copy of a mail the app sent is linked to the row the send wrote
src/server/mailbox-sync/sync-mailbox-folder.ts — one round for one folder: resume, restart once from the look-back on an expired or refused (400, 404) saved link, save time, status, counts and the note of emails left out
src/server/mailbox-sync/sync-mailbox.ts — Service: reads the shared mailbox (Inbox and Sent Items) into Communication under one lock per workspace, ending early when the settings change; one audit entry with counts only

## src/server/forms/name-check
src/server/forms/name-check/handle-name-check-post.ts — The check's handler: order of refusals, limits, open form, field check, a cap on searches running at once, then the result
src/server/forms/name-check/handle-name-check-post.test.ts — Tests the handler's refusals and limits, no cookie, no write and no logged name
src/server/forms/name-check/json-response.ts — A JSON answer with no caching
src/server/forms/name-check/keep-name-checks.ts — writes seen names and results to the draft
src/server/forms/name-check/kept-name-checks-keys.ts — draft metadata keys and their type
src/server/forms/name-check/kept-name-checks.test.ts — Tests reading and keeping a draft's name checks
src/server/forms/name-check/check-company-name.ts — Checks one name against this workspace's register copy; never throws
src/server/forms/name-check/check-company-name.test.ts — Tests the check: matches, empty register, timeout, failed or cut read, no name logged
src/server/forms/name-check/recheck-name-checks.ts — The check made on submit, for each shown name question; never trusts the browser
src/server/forms/name-check/recheck-name-checks.test.ts — Tests the submit check, the question keys and the stored metadata
src/server/forms/name-check/name-check-field-keys.ts — The keys of the company name questions in a form
src/server/forms/name-check/name-check-hold-error.ts — stops an acceptable submit for an unseen name
src/server/forms/name-check/name-check-proof-input-name.ts — form field name for the proof
src/server/forms/name-check/name-check-proof-mac.ts — the proof's signature
src/server/forms/name-check/with-name-check-results.ts — Puts a submission's results under nameCheckResults, keeping other metadata
src/server/forms/name-check/find-register-candidates.ts — Reads the register rows that could match a name in one raw query, with a statement timeout of at most 3 s and a 500-row cap
src/server/forms/name-check/find-register-candidates.test.ts — Tests the query: timeout in its transaction, workspace and rule filters, row cap and cut reads
src/server/forms/name-check/build-register-pattern.ts — The pattern a registered name must satisfy to be a possible match for the typed name
src/server/forms/name-check/build-register-pattern.test.ts — Tests that the pattern never refuses a name the matcher accepts
src/server/forms/name-check/register-pattern-words.ts — The ending words and plural or similar word forms the pattern is built from, derived from the matching rules
src/server/forms/name-check/get-register-key.ts — The typed name's joined key with SINGAPORE removed
src/server/forms/name-check/get-register-start-pattern.ts — The cheap first-two-letters pattern a register row must pass before the dear key test
src/server/forms/name-check/get-register-start-pattern.test.ts — Tests which register names the start pattern lets through
src/server/forms/name-check/get-register-blocked-first-chars.ts — The first letters and digits that rule a register name out before any pattern runs
src/server/forms/name-check/get-register-blocked-first-chars.test.ts — Tests that a blocked first character never refuses a name the start pattern accepts
src/server/forms/name-check/register-name-key-sql.ts — SQL that turns a register name into one run of capitals and digits
src/server/forms/name-check/register-rule-sql.ts — SQL half of the register rule: live local and foreign companies only
src/server/forms/name-check/register-rule-sql.test.ts — Tests that the SQL rule's lists equal the sync rule's lists
src/server/forms/name-check/register-upper-name-sql.ts — SQL for the register name in capitals with accents made plain
src/server/forms/name-check/register-accent-letters.ts — Accented letters and the plain letters they read as
src/server/forms/name-check/accented-letter-class.ts — A pattern piece for one letter and its accented forms
src/server/forms/name-check/accented-word-pattern.ts — A pattern piece for a word, each letter accent-tolerant
src/server/forms/name-check/apply-name-check-hold.ts — the name rule on Continue
src/server/forms/name-check/split-key-into-chunks.ts — Cuts a joined key where no known word crosses, so each piece is read alone
src/server/forms/name-check/submit-with-name-check.ts — Submit with the name rule
src/server/forms/name-check/list-chunk-readings.ts — Every way a key piece can be read as known words and plain letters
src/server/forms/name-check/load-kept-name-checks.ts — reads a draft's kept checks
src/server/forms/name-check/take-name-check-slot.ts — Limits register searches running at once in one process
src/server/forms/name-check/read-register-state.ts — The register's date and row count for this workspace, read without an ACRA permission
src/server/forms/name-check/is-register-row-kept.ts — The sync's own keep rule, applied to each row the query returns
src/server/forms/name-check/collect-name-matches.ts — The matching companies for a name: one per company, identical first, at most ten
src/server/forms/name-check/assess-company-name.ts — The outcome for a name against the rows read; a pure function
src/server/forms/name-check/assess-company-name.test.ts — Tests the outcomes, never a struck-off or other-type row, and the ten-record limit
src/server/forms/name-check/name-check-rules.ts — The matching word lists and limits, ported from Oakcloud (data only)
src/server/forms/name-check/name-check-seen-input-name.ts — form field name for the seen name
src/server/forms/name-check/normalize-company-name.ts — Trims a name and makes runs of spaces one space
src/server/forms/name-check/normalize-for-rules.ts — The upper-case, letters-and-digits form of a name used by the rules
src/server/forms/name-check/remove-diacritics.ts — Removes accents from a name
src/server/forms/name-check/tokenize-name.ts — The words of a normalised name
src/server/forms/name-check/with-kept-name-checks.ts — adds kept results to the page's questions
src/server/forms/name-check/ends-with-tokens.ts — True when the words end with the given words
src/server/forms/name-check/remove-longest-terminal-expression.ts — Removes the longest ignored ending (Pte Ltd, Group, and so on)
src/server/forms/name-check/remove-singapore-words.ts — Drops the word SINGAPORE from a name's words
src/server/forms/name-check/canonicalize-plural.ts — Reads a known plural word as its singular
src/server/forms/name-check/canonicalize-company-name.ts — The registry's form of a name: its words and its identical key
src/server/forms/name-check/canonicalize-company-name.test.ts — Oakcloud's matching cases, ported with made-up names
src/server/forms/name-check/same-similarity-family.ts — True when two different words belong to one curated family
src/server/forms/name-check/are-company-names-similar.ts — True when exactly one word differs, within its family
src/server/forms/name-check/classify-company-name-match.ts — Identical, similar or no match, for two names
src/server/forms/name-check/requires-company-name-review.ts — True for a name with a word that needs a manual review
src/server/forms/name-check/name-check-body-limit.ts — The largest check body accepted: 2 KB
src/server/forms/name-check/read-name-check-body.ts — Reads a check body with a declared length and a counted cap
src/server/forms/name-check/read-name-check-body.test.ts — Tests the body reader: missing length, over the limit, a body longer than declared
src/server/forms/name-check/name-check-request-schema.ts — The check request's shape: question key and a name of 2 to 300 characters
src/server/forms/name-check/parse-name-check-request.ts — Reads a check request's text, or null when it is not one
src/server/forms/name-check/pending-name-checks.ts — which name questions need checking
src/server/forms/name-check/read-kept-name-checks.ts — reads kept checks from metadata safely
src/server/forms/name-check/parse-name-check-request.test.ts — Tests request parsing: trim, length limits, wrong shapes
src/server/forms/name-check/has-name-check-field.ts — True when the form has a company name question with this key
src/server/forms/name-check/hold-for-name-check.test.ts — Tests which company names are held before going on
src/server/forms/name-check/hold-for-name-check.ts — decides which names to show before going on
src/server/forms/name-check/is-name-check-proof-valid.ts — verifies a check's proof
src/server/forms/name-check/check-name-check-rate.ts — The check's own allowances per minute and hour, by address and form
src/server/forms/name-check/check-pending-names.ts — checks unseen names, never throws
src/server/forms/name-check/check-name-check-rate.test.ts — Tests the allowances, the stop at the first full one, and that keys hold no address
src/server/forms/name-check/name-check-rate-key.ts — A keyed hash of a visitor's address bucket, for the rate keys (no address stored)
src/server/forms/name-check/log-check-failure.ts — Logs that the register could not be read, with the error's name and code only
src/server/forms/name-check/make-name-check-proof.test.ts — Tests the name check proof, with a property test
src/server/forms/name-check/make-name-check-proof.ts — signs a check's proof
src/server/forms/name-check/reason-code-of-check-error.ts — Tells a statement timeout from any other failed read

## src/server/workspace-settings
src/server/workspace-settings/update-esigning-cc-emails.ts — saves the always-CC list; a signed-in person with workspace update

## src/server/generation/id-numbers
src/server/generation/id-numbers/find-id-targets.ts — The encrypted ID number behind each officer, shareholder or contact key
src/server/generation/id-numbers/id-fields-in-template.test.ts — Tests for id-fields-in-template
src/server/generation/id-numbers/id-fields-in-template.ts — The ID number fields a template prints
src/server/generation/id-numbers/id-keys-in-fill.ts — The ID number fields a Word file really prints, and whose
src/server/generation/id-numbers/list-batch-id-numbers.ts — Field names and count of ID numbers a new batch will print (nothing decrypted)
src/server/generation/id-numbers/load-full-id-numbers.test.ts — Tests for load-full-id-numbers
src/server/generation/id-numbers/load-full-id-numbers.ts — Decrypts the ID numbers a document prints (the only generation import of decrypt)
src/server/generation/id-numbers/may-print-full-ids.test.ts — Tests for may-print-full-ids
src/server/generation/id-numbers/may-print-full-ids.ts — Whether this actor may print full ID numbers
src/server/generation/id-numbers/scrub-id-numbers.test.ts — Tests for scrub-id-numbers
src/server/generation/id-numbers/scrub-id-numbers.ts — Removes decrypted numbers from an error before it is logged or shown
src/server/generation/id-numbers/with-full-id-numbers.ts — A copy of a Word fill with full ID numbers, to print from
src/server/generation/id-numbers/write-id-number-audit.ts — The one audit entry per run that printed ID numbers: fields and count
src/server/generation/id-numbers/find-gone-id-owners.ts — Which of these record keys ("officer:<id>", "shareholder:<id>", "contact:<id>") name a record that is no longer there

## src/server/generation/live
src/server/generation/live/assert-live-id-owners.ts — The browser says whose a masked ID number is, and the full one is printed from that
src/server/generation/live/assert-not-live-text.ts — A draft with live text is never made again from its template: that would throw away what was written in it
src/server/generation/live/load-live-editor.ts — What the live editor needs beside the document: version number, how it was made, people and fees, names, and its added sections, signed
src/server/generation/live/load-live-lists.ts — Whom the document's company lists today for each repeated list
src/server/generation/live/load-live-people.ts — People of the company as a live list keeps them, read now, ID numbers masked
src/server/generation/live/assert-ids-in-full.ts — Stops a page with dots for an ID number from being finalised
src/server/generation/live/list-new-people.ts — Who joined the company since a document was made
src/server/generation/live/open-live-draft.ts — A live draft for a person to change, or the reason why not
src/server/generation/live/load-live-sources.ts — What the document's own company offers for its person and fee questions: its people as they are today, and its fees for someone who may see them
src/server/generation/live/load-new-people.ts — The people an edited document has that the stored one had not, as the records give them
src/server/generation/live/make-live-item.ts — The live document of one batch item, with the masked data it was made from
src/server/generation/live/pick-live-answer.ts — The values a picked person or fee gives a live document; saves nothing
src/server/generation/live/pick-live-people.ts — One person to add to a list of a live draft; saves nothing
src/server/generation/live/print-live-html.ts — The printable page of a live document
src/server/generation/live/print-opened-draft.ts — A file of a draft that opens otherwise than it was printed last, made as it opens
src/server/generation/live/read-stored-live.ts — The live text and values of a stored document or version, checked; null for one that is not live (an older document, a Word file)
src/server/generation/live/read-draft-live.ts — The live text of a draft as it opens: without the mistakes of an old conversion, with today's effective date, and what that changed
src/server/generation/live/unseen-repair-problem.ts — Why a draft that opens otherwise than it was printed last may not be finalised before somebody opened and saved it
src/server/generation/live/repair-draft.ts — A made document and its library sections without the mistakes of an old conversion, when it is made and when it is opened
src/server/generation/live/refresh-letter-values.ts — Reads the values of a live engagement letter again, from its agreement and the company's records, into the letter's own text
src/server/generation/live/refresh-live-people.ts — A live document with everybody as the records have them now, and who has left
src/server/generation/live/save-live-document.ts — Saves what a person changed in a live draft: its text, values and sections
src/server/generation/live/write-live-document.ts — Stores a changed live document
src/server/generation/live/load-typed-ids.ts — The full ID numbers typed for a live document, from its batch item
src/server/generation/live/keep-typed-ids.ts — Adds the ID numbers typed for a live document to its batch item
src/server/generation/live/refresh-live-agreement.ts — A live letter with the services, fees, companies and people its agreement has now
src/server/generation/live/accept-shown-live.ts — The document as its page showed it, taken only as an edit of the one made here from the same answers: whatever stands in the page without anybody having typed it must read as the server reads it now, or nothing is made and the person is told what moved
src/server/generation/live/check-edited-live.ts — What a person made of a live document, as it may be stored: only a change the editor can make, people and ID numbers read from the records and never taken from the browser, a typed ID number masked, and who changed which value written here
src/server/generation/live/assert-nobody-doubled.ts — Refuses an edit that puts one person into a list a second time
src/server/generation/live/picked-answer.ts — A person or fee picked for the question key
src/server/generation/live/with-removed-people.ts — The made document with whoever was taken out on the page, so that what was written about them comes back with them

## src/server/generation/live/sections
src/server/generation/live/sections/pick-live-sections.ts — Sections made for a draft, from the library or in own words, and signed; refuses any final paper
src/server/generation/live/sections/signed-section.ts — The server's mark on a section it made for one document
src/server/generation/live/sections/read-signed-sections.ts — Those sent back with a save, refused when not this server's for this document
src/server/generation/live/sections/sign-stored-sections.ts — The added sections of a stored draft, signed for its editor

## src/server/generation/sections
src/server/generation/sections/load-batch-templates.ts — A batch's templates at the versions asked for, with where each uses its fields, and the standard clauses
src/server/generation/sections/load-picked-templates.ts — The active templates a person picked, at the version their page showed; a version that is gone is refused
src/server/generation/sections/template-field-uses.ts — Every value a template needs and the sections that use it
src/server/generation/sections/load-rule-values.ts — What the section rules read, by company then template
src/server/generation/sections/check-section-ticks.ts — Refuses switches from an agent or automation and wrong ones; tells of a section its template no longer has
src/server/generation/sections/gone-section-names.ts — What sections a template no longer has were called, from its versions
src/server/generation/sections/decide-item-sections.ts — Which sections one company's document has
src/server/generation/sections/read-item-sections.ts — The sections kept on a batch item
src/server/generation/sections/keep-asked-answers.ts — The person and fee answers a company's documents ask for
src/server/generation/sections/load-item-parts.ts — One batch item's sections, answers and fields, shared by checking and making it
src/server/generation/sections/read-item-deciders.ts — What decided each section when a batch item was started (configuration.sections)

## src/server/generation/sources
src/server/generation/sources/document-specs.ts — What the questions of a batch are for one of its documents: a field made in its own text is as that text has it, with its own usual answer; any other is of the kind the batch settled on
src/server/generation/live/load-field-names.ts — What a document that was made calls these fields
src/server/generation/live/load-item-field-names.ts — What the document a batch item made calls these fields
src/server/generation/sources/load-company-sources.ts — What each chosen company offers for the person and fee questions (for the wizard)
src/server/generation/sources/load-company-people.ts — A company's current people with the record each heading reads from (server only)
src/server/generation/sources/list-company-people.ts — The same people as the browser gets them; namesakes carry a masked detail
src/server/generation/sources/list-company-fees.ts — Active fees on active services; null for someone who may not see fees
src/server/generation/sources/batch-questions.ts — Every value a batch's templates ask for, and the person and fee questions among them
src/server/generation/sources/find-answer-person.ts — The person a key names for one question, or a refusal
src/server/generation/sources/find-former-person.ts — The name of somebody a company no longer lists, and whether they left since a moment
src/server/generation/sources/check-company-answers.ts — Checks a batch's answers; a picked fee becomes its amount
src/server/generation/sources/resolve-company-answers.ts — What one company's answers print, ID numbers masked with whose they are
src/server/generation/sources/read-item-answers.ts — Reads the answers kept on a batch item
src/server/generation/sources/picked-detail-keys.ts — The details beside the name of every person picked for a question of a batch item
src/server/generation/sources/person-contact-select.ts — The contact columns a picked person is read from
src/server/generation/sources/changeable-record-keys.ts — The record fields each template prints that may be changed for a batch
src/server/generation/sources/contact-detail-keys.ts — The details of a picked person that are read from the contacts
src/server/generation/sources/hide-contact-keys.ts — The missing keys of a document as this person may be told: blank contact details are one and the same without contacts:read
src/server/generation/sources/load-company-summaries.ts — The main details of the chosen companies, in four queries however many there are
src/server/generation/sources/load-record-reader.ts — One company's record as its documents print it, read once for all its documents
src/server/generation/sources/read-record-changes.ts — The record values changed for one batch as they print, with the date behind each date
src/server/generation/sources/read-word-record-fields.ts — Every place a Word template's file prints a company field
src/server/generation/sources/write-record-change-audits.ts — One audit entry for each company with changed record values: the fields' names, never a value

## src/server/generation/people
src/server/generation/people/check-picks.ts — Refuses picks the company does not offer
src/server/generation/people/load-company-parties.ts — A company's officers and shareholders, one per person, without ID numbers
src/server/generation/people/load-party-rows.ts — Officer and shareholder rows with the hash they are grouped by (server only)
src/server/generation/people/load-person-of.ts — Whose record a key of a post, holding or contact is, in one company
src/server/generation/people/load-picked-people.ts — The picked people as Word template items
src/server/generation/people/search-party-contacts.ts — Contacts matching a search for a people list, each with an e-mail or company to tell them apart (never by ID number)
src/server/generation/people/shareholder-person.ts — A shareholder as a person in a list
src/server/generation/people/stale-pick-error.ts — The refusal, by name, of a picked person the company no longer lists
src/server/generation/people/read-picked-people.ts — The picked people as items, and the keys of those who are gone; the company is read once
src/server/generation/people/load-company-people.ts — Everybody on a company's record, each once with their posts, for Add person
src/server/generation/people/new-person-row.ts — The blank row of somebody typed for one document
src/server/generation/count-listed-generated-documents.ts — how many generated documents the list filters match
src/server/generation/listed-letter-where.ts — Leaves the unmade letter of an agreement out of every list, count and search
src/server/generation/cancelled-letter-where.ts — The letters of agreements cancelled before they were in force, listed under Archived
src/server/generation/generated-list-where.ts — the where clause of the generated documents list
src/server/generation/list-generation-work.ts — One page of the list of documents with the person's unfinished generations among them, and the counts
src/server/sharepoint/browse-library-folders.ts — Service: one page of folders inside the clients folder (companies:update)
src/server/sharepoint/create-library-folder.ts — Service: makes a named folder inside the clients folder, outside other companies' folders, and links it (companies:update, audited)
src/server/sharepoint/holds-other-company-folder.ts — whether another company's linked folder sits inside a folder
src/server/sharepoint/is-in-other-company-folder.ts — whether a folder is, or is inside, another company's linked folder
src/server/sharepoint/library-folder-types.ts — types: folder listing and search results of the link dialog
src/server/sharepoint/load-clients-folder-name.ts — the clients folder setting, for wording on pages
src/server/sharepoint/load-folder-trail.ts — the folders from the library's top down to one folder
src/server/sharepoint/load-library-label.ts — the library's name as "site – library"
src/server/sharepoint/search-library-folders.ts — Service: finds folders by name inside the clients folder (companies:update)
src/server/forms/apply-editor-keys.ts — applyEditorKeys(base, row): the flags the option editor owns written onto a stored choice with Oakcloud's key names; other keys kept
src/server/forms/build-country-list.test.ts — Test: buildCountryList(): the countries as {value, label}, names from Intl, sorted
src/server/forms/build-country-list.ts — buildCountryList(): the countries as {value, label}, names from Intl, sorted
src/server/forms/build-currency-list.test.ts — Test: buildCurrencyList(): the ISO currencies as {value: code, label: "CODE - name"}
src/server/forms/build-currency-list.ts — buildCurrencyList(): the ISO currencies as {value: code, label: "CODE - name"}
src/server/forms/build-option-list-row.ts — buildOptionListRow(list, workspaceId, userId): the row to insert for one built-in option list (protected)
src/server/forms/built-in-country-codes.ts — COUNTRY_REGION_CODES: the region codes of Oakcloud's country list
src/server/forms/built-in-nationalities.test.ts — Test: nATIONALITIES: Oakcloud's list of nationalities
src/server/forms/built-in-nationalities.ts — NATIONALITIES: Oakcloud's list of nationalities
src/server/forms/built-in-option-lists.test.ts — Test: bUILT_IN_OPTION_LISTS: the four built-in lists (countries, nationalities, currencies, SSIC) with Oakcloud's names and keys
src/server/forms/built-in-option-lists.ts — BUILT_IN_OPTION_LISTS: the four built-in lists (countries, nationalities, currencies, SSIC) with Oakcloud's names and keys
src/server/forms/can-name-respondent.test.ts — Tests which questions may name the respondent
src/server/forms/can-name-respondent.ts — says whether a question's answer may name the respondent
src/server/forms/check-signature-answer.test.ts — Test: checkSignatureAnswer(text, isRequired): a typed name (200 characters) or a drawn PNG within the size cap, re-encoded clean; anything else is refused
src/server/forms/check-signature-answer.ts — checkSignatureAnswer(text, isRequired): a typed name (200 characters) or a drawn PNG within the size cap, re-encoded clean; anything else is refused
src/server/forms/choice-settings-patch.test.ts — Test: choiceSettingsPatch(settings): the four choice validation keys in Oakcloud's names (off removes the key), for mergeFieldValidation
src/server/forms/choice-settings-patch.ts — choiceSettingsPatch(settings): the four choice validation keys in Oakcloud's names (off removes the key), for mergeFieldValidation
src/server/forms/choices/check-choice-answer.test.ts — Test: checkChoiceAnswer(field, raw, answers, fields, partial): checks a choice answer and returns it in Oakcloud's stored shape
src/server/forms/choices/check-choice-answer.ts — checkChoiceAnswer(field, raw, answers, fields, partial): checks a choice answer and returns it in Oakcloud's stored shape
src/server/forms/choices/check-choice-entry.test.ts — Test: checkChoiceEntry(option, entry, partial): one pick against its option: Other text, nested picks, one-choice mode, locked children
src/server/forms/choices/check-choice-entry.ts — checkChoiceEntry(option, entry, partial): one pick against its option: Other text, nested picks, one-choice mode, locked children
src/server/forms/choices/choice-answer-types.ts — Types of a stored choice answer: the read entry, the stored shape and a label node
src/server/forms/choices/format-choice-answer.test.ts — Test: formatChoiceAnswer(raw, options): a choice answer as people read it, "Label (detail; child)"
src/server/forms/choices/format-choice-answer.ts — formatChoiceAnswer(raw, options): a choice answer as people read it, "Label (detail; child)"
src/server/forms/choices/format-choice-entry.ts — formatChoiceEntry(entry, options): one pick as text with its Other text and nested picks
src/server/forms/choices/has-choice-object.test.ts — Test: hasChoiceObject(value): whether a stored answer is a choice object or a list holding one
src/server/forms/choices/has-choice-object.ts — hasChoiceObject(value): whether a stored answer is a choice object or a list holding one
src/server/forms/choices/is-choice-type.test.ts — Test: isChoiceType(type): whether a question type is single choice, multiple choice or dropdown
src/server/forms/choices/is-choice-type.ts — isChoiceType(type): whether a question type is single choice, multiple choice or dropdown
src/server/forms/choices/is-option-shown.test.ts — Test: isOptionShown(option, answers, fields): whether a choice's own show rule holds
src/server/forms/choices/is-option-shown.ts — isOptionShown(option, answers, fields): whether a choice's own show rule holds
src/server/forms/choices/match-choice-label.ts — matchChoiceLabel(options, text): the option a typed label means, or null
src/server/forms/choices/match-choice-option.test.ts — Test: matchChoiceOption(options, text): the option whose stored value matches, exactly then trimmed
src/server/forms/choices/match-choice-option.ts — matchChoiceOption(options, text): the option whose stored value matches, exactly then trimmed
src/server/forms/choices/min-selected-message.test.ts — Test: minSelectedMessage(label, minimum): the line for too few ticks
src/server/forms/choices/min-selected-message.ts — minSelectedMessage(label, minimum): the line for too few ticks
src/server/forms/choices/read-choice-answer.test.ts — Test: readChoiceAnswer(raw): a stored choice answer (text, object or list) as entries; never throws
src/server/forms/choices/read-choice-answer.ts — readChoiceAnswer(raw): a stored choice answer (text, object or list) as entries; never throws
src/server/forms/choices/read-one-choice-entry.ts — readOneChoiceEntry(raw, depth): one stored pick as an entry, nesting capped at two levels
src/server/forms/choices/serialize-choice-entry.test.ts — Test: serializeChoiceEntry(entry): an entry in Oakcloud's stored shape (plain text when nothing else is in it)
src/server/forms/choices/serialize-choice-entry.ts — serializeChoiceEntry(entry): an entry in Oakcloud's stored shape (plain text when nothing else is in it)
src/server/forms/count-preset-usage.ts — countPresetUsage(db, ids): how many questions use each option list (linked, or holding an old copied id)
src/server/forms/create-option-preset.ts — createOptionPreset(ctx, input): makes an option list from a name and CSV; any bad row saves nothing; audited
src/server/forms/delete-option-preset.ts — deleteOptionPreset(ctx, input): deletes an unused, unprotected option list; refused with the count when used; audited
src/server/forms/ensure-built-in-option-lists.ts — ensureBuiltInOptionLists(ctx): adds the built-in lists a workspace lacks; never edits an existing list; audited when it adds
src/server/forms/entry-choice-text.ts — A choice question kept one slot per entry as text: one numbered line per entry, Other text and nested picks worded as elsewhere
src/server/forms/load-ssic-option-list.ts — loadSsicOptionList(ctx): the workspace's live SSIC codes as an option list "code - description"
src/server/forms/merge-child-rows.ts — mergeChildRows(children, stored): the nested choices of one option back to their stored shape
src/server/forms/merge-edited-options.test.ts — Test: mergeEditedOptions(rows, entries): the option editor's rows back to stored options; a reworded row keeps its stored value
src/server/forms/merge-edited-options.ts — mergeEditedOptions(rows, entries): the option editor's rows back to stored options; a reworded row keeps its stored value, and a panel that is out of date is refused
src/server/forms/merge-option-row.ts — mergeOptionRow(row, stored, taken): one editor row back to its stored shape, keeping every key the editor does not own
src/server/forms/normalize-preset-key.test.ts — Test: normalizePresetKey(name): Oakcloud's key for an option list name (trimmed, spaces and underscores collapsed, lower case)
src/server/forms/normalize-preset-key.ts — normalizePresetKey(name): Oakcloud's key for an option list name (trimmed, spaces and underscores collapsed, lower case)
src/server/forms/option-preset-schemas.test.ts — Test: zod schemas for making, replacing, renaming and deleting an option list
src/server/forms/option-preset-schemas.ts — Zod schemas for making, replacing, renaming and deleting an option list
src/server/forms/option-row-schema.test.ts — Test: optionRowsSchema: the rows the option editor sends (label, flags, Other box, tooltip, detail, one level of nested choices)
src/server/forms/option-row-schema.ts — optionRowsSchema: the rows the option editor sends (label, flags, Other box, tooltip, detail, one level of nested choices)
src/server/forms/option-row-types.ts — The OptionRow and OptionChildRow types: one choice as the editor sends it
src/server/forms/parse-preset-csv.test.ts — Test: parsePresetCsv(csv): an option list from CSV (label, or value,label) with Oakcloud's limits and row errors
src/server/forms/parse-preset-csv.ts — parsePresetCsv(csv): an option list from CSV (label, or value,label) with Oakcloud's limits and row errors; a file with no rows is refused
src/server/forms/public/apply-option-rules.test.ts — Test: hides and disables choices whose own rule fails, in the browser; a ticked choice always stays
src/server/forms/public/apply-option-rules.ts — Hides and disables choices whose own rule fails, in the browser, judged per entry inside a repeating section; a ticked choice always stays
src/server/forms/public/child-input-name.test.ts — Test: childInputName(key, option): the posted name of a nested pick (child:KEY:i)
src/server/forms/public/child-input-name.ts — childInputName(key, option): the posted name of a nested pick (child:KEY:i)
src/server/forms/public/detail-input-name.test.ts — Test: detailInputName(key, option, child): the posted name of an Other box (detail:KEY:i or detail:KEY:i:j)
src/server/forms/public/detail-input-name.ts — detailInputName(key, option, child): the posted name of an Other box (detail:KEY:i or detail:KEY:i:j)
src/server/forms/public/dropdown-value-of-text.ts — The stored value of the wording typed or picked in a dropdown that takes its own answer
src/server/forms/public/dropdown-value-of-text.test.ts — Test: a wording becomes its value; a value, own text and a shared wording stay as typed
src/server/forms/public/kept-choice-answer.test.ts — Test: keptChoiceAnswer(field, value): the real picks of a wrong choice answer, to keep on the draft
src/server/forms/public/kept-choice-answer.ts — keptChoiceAnswer(field, value): the real picks of a wrong choice answer, to keep on the draft
src/server/forms/public/pages/with-section-markers.ts — A page's questions with the start and end markers of each repeating section that has a question on the page
src/server/forms/public/parse-option-rule.ts — parseOptionRule(text): a choice's rule from its data attribute, or null
src/server/forms/public/public-choice-row-class.test.ts — Test: publicChoiceRowClass(field): the row class of a question (choices on the right get the inline class)
src/server/forms/public/public-choice-row-class.ts — publicChoiceRowClass(field): the row class of a question (choices on the right get the inline class, except at 25% and 33% width)
src/server/forms/public/public-option-to-choice.test.ts — Test: publicOptionToChoice(option): a public option back as a typed choice, for the page's own checks of a draft
src/server/forms/public/public-option-to-choice.ts — publicOptionToChoice(option): a public option back as a typed choice, for the page's own checks of a draft
src/server/forms/public/read-posted-children.ts — readPostedChildren(form, key, index, option): the nested picks posted under one option, with locked ones added
src/server/forms/public/read-posted-choice.test.ts — Test: readPostedChoice(form, field): a choice answer from the post in Oakcloud's shape (Other text and nested picks)
src/server/forms/public/read-posted-choice.ts — readPostedChoice(form, field): a choice answer from the post in Oakcloud's shape (Other text and nested picks), read in full up to the choice limit
src/server/forms/public/read-posted-detail.ts — readPostedDetail(form, key, option, index, childIndex): the Other text posted for an option that has an Other box
src/server/forms/public/read-posted-multiple.ts — readPostedMultiple(form, field): the ticked boxes of a multiple choice in option order, locked ones added
src/server/forms/public/read-posted-pick.ts — readPostedPick(form, key, options, value): one posted pick with its Other text and nested picks
src/server/forms/public/read-posted-signature.test.ts — Test: readPostedSignature(form, key): the typed name, else the drawn picture (never cut to the length of a text answer)
src/server/forms/public/read-posted-signature.ts — readPostedSignature(form, key): the typed name, else the drawn picture (never cut to the length of a text answer)
src/server/forms/public/read-posted-value.test.ts — Tests: readPostedValue
src/server/forms/public/read-posted-value.ts — One question's posted answer whatever its type, the one reader for a page question and for an entry of a section: a choice in Oakcloud's shape, a signature (typed name or picture), else its text with a split phone's code and a time's zone
src/server/forms/public/to-choice-settings.test.ts — Test: toChoiceSettings(validation): the layout, side-by-side, minimum and own-answer settings a choice question shows
src/server/forms/public/to-choice-settings.ts — toChoiceSettings(validation): the layout, side-by-side, minimum and own-answer settings a choice question shows
src/server/forms/public/to-public-option.ts — toPublicOption(option, children): one choice as the browser gets it (detail HTML sanitised, no stored entry)
src/server/forms/public/to-public-options.test.ts — Test: toPublicOptions(options): a question's choices as the browser gets them, nested choices one level
src/server/forms/public/to-public-options.ts — toPublicOptions(options): a question's choices as the browser gets them, nested choices one level
src/server/forms/rename-option-preset.ts — renameOptionPreset(ctx, input): renames an unprotected option list; a clashing name is refused; audited
src/server/forms/renaming-unfinished-error.ts — the error for settings that were stored when the renaming stopped part way
src/server/forms/replace-option-preset-csv.ts — replaceOptionPresetCsv(ctx, input): replaces an option list's choices from CSV; never for SSIC or a locked list; audited
src/server/forms/resolve-preset-options.ts — resolvePresetOptions(ctx, rows): gives each question linked to a list the list's choices (SSIC from the workspace table); writes nothing
src/server/forms/respondent-name-from-answers.test.ts — Tests building the respondent name
src/server/forms/respondent-name-from-answers.ts — builds the respondent name from the chosen questions, in form order
src/server/forms/same-stored-choices.test.ts — Test: sameStoredChoices(a, b): whether two stored option lists mean the same, so a save that changes nothing writes nothing
src/server/forms/same-stored-choices.ts — sameStoredChoices(a, b): whether two stored option lists mean the same, so a save that changes nothing writes nothing
src/server/forms/set-or-delete.ts — setOrDelete(target, key, value): sets a key, or removes it when the value is undefined
src/server/forms/to-choice-rules.test.ts — Test: toChoiceRules(options, validation): the options, minimum ticks and own-answer switch a choice question is checked against
src/server/forms/to-choice-rules.ts — toChoiceRules(options, validation): the options, minimum ticks and own-answer switch a choice question is checked against
src/server/forms/unique-option-value.ts — uniqueOptionValue(label, taken): a stored value for a new choice, numbered when the wording is already used

## src/server/templates/versions
src/server/templates/versions/write-template-version.ts — Keeps a template's new version in the caller's transaction; the first time also the version replaced. Every write that raises a template's version calls it
src/server/templates/versions/write-partial-version.ts — The same for a library section
src/server/templates/versions/load-clause-versions.ts — The sections a template uses, nested ones too, with their versions at that moment
src/server/templates/versions/list-template-versions.ts — A template's versions, newest first, with who saved each
src/server/templates/versions/list-partial-versions.ts — A section's versions, newest first, with who saved each
src/server/templates/versions/get-template-version.ts — One version of a template or NotFound
src/server/templates/versions/get-partial-version.ts — One version of a section or NotFound
src/server/templates/versions/is-version-number.ts — True for a number a version column can hold
src/server/templates/versions/find-changed-clauses.ts — Which sections changed or went since a template version was kept
src/server/templates/versions/restore-template-version.ts — Writes an old version of a template as a new one; changes no section; a Word file must still be there and match
src/server/templates/versions/restore-partial-version.ts — Publishes an old version of a section as a new one, keeping its reference name and any draft
src/server/templates/versions/partial-restore-problem.ts — Why a section version cannot be restored (blank, or a Word file that is not here)

## src/server/generation/versions
src/server/generation/versions/start-document-change.ts — First step of every write that changes a document's text: locks it, refuses one out for signing, keeps the text from before history began
src/server/generation/versions/load-made-live.ts — A live document as it was first made
src/server/generation/versions/keep-document-version.ts — Last step: keeps the document as it now stands as its next version
src/server/generation/versions/lock-generated-document.ts — Locks one generated document's row until the transaction ends
src/server/generation/versions/find-newest-version-number.ts — The number of a document's newest version, 0 when none is kept
src/server/generation/versions/list-document-versions.ts — A document's versions, newest first, with who saved each
src/server/generation/versions/load-renewals.ts — When documents took a newer text of their template, and that in words
src/server/generation/versions/get-document-version.ts — One version of a document or NotFound
src/server/generation/versions/compare-document-versions.ts — What differs between two versions, from the older to the newer
src/server/generation/versions/read-version-blocks.ts — The words of one version to compare, or null when its Word file cannot be read
src/server/generation/versions/read-version-word-file.ts — The Word file a version had, also the one it was imported with, or null
src/server/generation/versions/restore-document-version.ts — Puts an old version of a draft back as a new one, with its file, PDF, page size and unfilled fields
src/server/generation/versions/restore-blocked-reason.ts — Why a document that is not a draft cannot be restored
src/server/generation/versions/list-document-files.ts — Every stored file a document and its versions name, for the purge
src/server/generation/versions/discard-document-files.ts — Removes those files once the document is gone for good
src/server/generation/versions/version-letter.ts — The font and spacing of one version of a document, or null for the default
src/server/generation/versions/version-margins.ts — The page margins one version of a document has of its own, or null for the workspace's: read from its page, or from its text when it is a live one, which keeps no page

## src/server/templates/convert-word
src/server/templates/convert-word/convert-word-template.ts — Makes an Oakportal version of a Word template: a new template beside it, turned off, whose first version keeps the report of what carried over and which Word file it came from
src/server/templates/convert-word/converted-template-name.ts — "Board letter (Oakportal)", within the 200 characters a template's name may have
src/server/templates/convert-word/get-conversion.ts — Where a converted template came from and its report, kept with its first version; null for a template that was not converted
src/server/templates/convert-word/find-conversion-report.ts — The report of the conversion a template's text came from, also through copies of it
src/server/templates/convert-word/list-conversions.ts — The live Oakportal templates made from a Word template, newest first
src/server/templates/convert-word/find-older-conversions.ts — The live templates a converter below 3 made, for the list filter and the note, without those closed after a correction by hand
src/server/templates/convert-word/read-older-conversion.ts — What the note about an older conversion says: the newer version, the Word template, the recycle bin or by hand; nothing for people who may not convert
src/server/templates/convert-word/close-older-conversion.ts — Closes the note about an older conversion after a correction by hand, as a version of the template
src/server/templates/convert-word/came-from-old-converter.ts — Whether a template's text was made by a converter that had the date mistake
src/server/templates/convert-word/repair-converted.ts — Repairs a text that the old converter made and leaves every other as it is
src/server/templates/convert-word/old-converter-sections.ts — The library sections whose words came out of a template an older converter made
src/server/templates/convert-word/repair-sections.ts — Library sections without the mistakes of an old conversion
src/server/templates/convert-word/render-word-sample-pdf.ts — A Word template filled with the sample company, the one the template preview uses, as a PDF
src/server/templates/sample-company-id.ts — The company every preview is filled in for: the first live one of the workspace
src/server/templates/letter-schemas.test.ts — Tests that templates and sections are saved with fonts of the list only, and that the history tells a font change
src/server/templates/workspace-margins.ts — The page margins this workspace's templates print with when they have none of their own: the letterhead's, or Oakportal's when no letterhead is on

## src/server/templates/switch
src/server/templates/switch/find-template-switch.ts — What turning a template on or off means now: use, replace, back, on or off, and the two templates that change places
src/server/templates/switch/find-stand-in.ts — The Oakportal version that is on in the place of a Word template that is off, or null
src/server/templates/switch/read-switch-record.ts — What was noted the last time a template took its Word template's place
src/server/templates/switch/list-template-users.ts — The preset rows and automation document steps that name some templates
src/server/templates/switch/count-open-runs.ts — How many automation runs under way still have a document to make from a template
src/server/templates/switch/plan-template-switch.ts — Works out what a switch would change and what stops it, for the dialog and again under the locks; its stamp stands for all that was shown
src/server/templates/switch/switch-template.ts — Turns a template on or off, or lets an Oakportal version change places with its Word template or with the older version of it that is on, in one transaction
src/server/templates/switch/lock-template-users.ts — Locks automations with a document step, presets, then the templates, always in that order
src/server/templates/switch/move-template-links.ts — Points preset rows and automation steps at another template, in place
src/server/templates/switch/step-template-id.ts — The template a document step's stored settings name, or null
src/server/templates/switch/with-step-template.ts — A document step's stored settings with another template, the rest unchanged

## src/server/esigning/anchors
src/server/esigning/anchors/anchor-box.ts — The signature box a line of a printed signature block gets: on its page, exactly where the line stands
src/server/esigning/anchors/anchor-key-at.ts — The line of a signature block a box stands on, or null for a box a person put somewhere else
src/server/esigning/anchors/document-refreshed.ts — The "change" of the event written when a document of a draft envelope was finalised again with other text (refreshDraftEnvelopes)
src/server/esigning/anchors/find-moved-page-warnings.ts — One line for each document that was changed and finalised again after a person had placed boxes on it: the text may have moved from under them
src/server/esigning/anchors/list-unassigned-blocks.ts — The signature blocks of an envelope's documents that no signer matches and no box stands on yet, for a person to assign
src/server/esigning/anchors/load-envelope-anchors.ts — The signature blocks of an envelope's finalised generated documents, with their places in the PDF
src/server/esigning/anchors/load-signer-matches.ts — The signer of the envelope for each person of the given signature blocks, by the person's key (anchorPersonKey); see matchSigners
src/server/esigning/anchors/match-signers.test.ts — Tests and property tests that a signer is matched by key, post, contact or ID number, never by name; and that a moved box stops belonging to its block
src/server/esigning/anchors/match-signers.ts — Which signer each person of the signature blocks is: the one noted for the key, else by the same post, contact or ID number; everyone else is left out
src/server/esigning/anchors/keep-signer-keys.ts — Notes in the envelope which signer the documents mean by which key
src/server/esigning/anchors/read-signer-keys.ts — Reads that note for one signer
src/server/esigning/anchors/find-unsure-signers.ts — The signers of an old draft envelope who stand on the block of somebody else of their name, asked about before it is sent
src/server/esigning/anchors/block-who.ts — Whom a signature block is for, in words
src/server/esigning/anchors/chosen-line.ts — The line of a block somebody chose the signer for, as it is kept
src/server/esigning/anchors/chosen-signers.ts — The lines of an envelope whose signer somebody chose by hand
src/server/esigning/anchors/keep-chosen-signers.ts — Keeps which lines somebody chose the signer for when the fields are saved
src/server/esigning/anchors/signer-unsure-message.ts — What is said when a signer stands on the block of somebody else of their name
src/server/esigning/assert-in-no-other-draft.ts — Refuses a made document that is in another draft envelope, or that a half-made one was begun for
src/server/esigning/made-documents-of.ts — The made documents among what goes in an envelope, also by their PDF in the vault
src/server/esigning/anchors/place-anchored-fields.ts — Puts a box on each line of the signature blocks of a draft's documents for the signer who is that person, where they have no signature yet
src/server/esigning/anchors/place-blocks-first.ts — The first step of Auto-place: boxes on the documents' own signature blocks
src/server/esigning/anchors/box-select.ts — The columns of a box that openSignLines reads
src/server/esigning/anchors/find-unsigned-block-warnings.ts — One warning for each document with a signature block nobody signs
src/server/esigning/anchors/find-scope-line-warnings.ts — One warning for each letter with a line to sign inside a scope of work
src/server/esigning/anchors/open-sign-lines.ts — The signature blocks of a document no box stands on yet
src/server/esigning/anchors/open-sign-lines.test.ts — Tests which blocks count as without a box
src/server/esigning/anchors/refresh-draft-envelopes.ts — A document that was unlocked, changed and finalised again is brought up to date in every envelope not sent yet: its fingerprint and pages, and the boxes on its signature blocks, which move with the text
src/server/esigning/generate-signature-id.ts — The public id of one signature, for example SIG-4M8T-WQ2C
src/server/esigning/random-public-code.ts — A code people read from paper and type in: the prefix and two groups of four, for example OAK-7F3K-29QD

## src/server/generation/person-answers
src/server/generation/person-answers/item-people.ts — The party keys a batch item was made for, per section tag (configuration.people)
src/server/generation/person-answers/item-person-answers.ts — The answers about each person kept with a batch item (configuration.personAnswers)
src/server/generation/person-answers/lists-in-use.test.ts — Tests: the lists of people the wizard asks about
src/server/generation/person-answers/lists-in-use.ts — The lists of people the documents of this batch really print: a list is asked for a company only when one of its templates has a section for it that is on there. A Word template always prints its lists
src/server/generation/person-answers/person-answer-problems.ts — What is wrong with the answers about the picked people so far (an answer that is required, a number that is not one, numbers that do not add up), by company, in plain words
src/server/generation/person-answers/pick-problems.test.ts — Tests: pickProblems
src/server/generation/person-answers/with-fields.ts — Questions about a person joined with more of them, each key once
src/server/generation/person-answers/pick-problems.ts — A section the template asks people about, with each chosen company's officers and shareholders

## src/server/generation/repeats
src/server/generation/repeats/default-people.ts — Whom a list prints when nobody chose (an agent or an automation made the document): every current director or shareholder, and for a list of contacts all of the company's contacts, as in a Word template
src/server/generation/repeats/load-repeat-people.ts — The people of every list the repeated sections print for one company, picked or by default, with their answers
src/server/generation/repeats/choose-agreement-people.ts — The signers or representatives one document chose itself, from the agreement's copy, the records or typed
src/server/generation/repeats/empty-person-fields.ts — The fields about a person that this document prints without a value: those that have to be filled, and those that are only told
src/server/generation/repeats/people-to-print.ts — The people as they are printed: each known full ID number in place of the masked one
src/server/generation/repeats/printed-person-ids.ts — The ID-number fields the repeated sections of this document print, and whose each is: only the people a section really prints, so nobody else's number is read

## src/server/generation/drafts
src/server/generation/drafts/draft-step.ts — The step a saved draft was left at, of the three there are now; older drafts count four, or two with sending as a third
src/server/generation/drafts/kept-wording-schema.ts — The documents of a saved batch somebody wrote in, by company then template: each checked as any stored live document is

## src/server/generation/setup
src/server/generation/setup/check-setup-answers.ts — One company's answers, checked (checkCompanyAnswers)
src/server/generation/setup/check-setup-picks.ts — One company's picked people, by list, checked (checkPicks). With tell each person is checked by themselves: one who left the company is told and left out, and the others stay
src/server/generation/setup/fill-setup-defaults.ts — The answers of a batch with a default for everything nobody has touched yet: the only person who fits a question, the single fee of its service, and everyone in a list that starts with everyone
src/server/generation/resolutions/document-template.ts — The template of one document, with the resolutions and sections it has, in its own order
src/server/generation/resolutions/refuse-lost-resolutions.ts — Stops, or tells of, the documents of a company whose template has no place for the resolutions given
src/server/generation/missing-notice-problem.ts — Why a made document whose text says a section is missing may not go out
src/server/generation/resolutions/compose-batch-template.ts — Puts a list of resolutions into a template and says which of them cannot be printed
src/server/generation/resolutions/load-resolution-clauses.ts — The standard clauses of a list of resolutions, or what is wrong with each
src/server/generation/resolutions/read-word-clause.ts — A standard clause that is a Word file from Oakcloud, as text of a template
src/server/generation/sections/has-template-text.ts — Whether a stored version of a template has any text
src/server/generation/setup/open-setup-documents.ts — One document of the batch before it is made
src/server/generation/setup/own-answers-schema.ts — The answers of each document of a batch, by company then template: values, people, dates and resolutions
src/server/generation/setup/pick-setup-answer.ts — The values one picked person or fee gives the documents of a batch that is not made yet (pickedAnswer). What a contact holds stays hidden from somebody who may not read contacts, as in the rest of the page
src/server/generation/setup/pick-setup-people.ts — One person to add to a list of a document that is not made yet, as the document will keep them (loadLivePeople). Nothing is saved
src/server/generation/setup/prepare-batch.ts — One document of a batch before it is made: its template as the page showed it, its sections, the values typed for it, and what its batch item keeps, from which it is made now or again later
src/server/generation/setup/seal-reading.ts — The seal of what a document is read from that the person at the page has no hand in: wording, record values, who is on record
src/server/generation/setup/settle-answers.ts — One company's part of a batch's answers. own: those for one document only, by template
src/server/generation/setup/setup-list-problems.test.ts — Test: templates that share a list of people do not get each other's questions
src/server/generation/setup/setup-list-problems.ts — What is still wrong with the lists of people the documents of a batch really print: a list nobody was chosen for, and an answer about a listed person that is missing or no number. In plain words, with the company
src/server/generation/setup/tell-problem.ts — Something that keeps documents from being made, in words
src/server/generation/setup/word-questions-template.ts — The questions of a Word template as a page of its own: one line for each value it asks for or prints from the company, so that the same boxes, blanks and order serve a template whose text cannot be shown here
src/server/generation/setup/load-setup-template.ts — The document a pick on the page is made in: its company and its template at the version the page shows
src/server/generation/signing/assert-nothing-blank.ts — A document goes into an envelope only when every field in its text is filled in, whatever the page said
src/server/generation/signing/assert-agreements-stand.ts — Stops an envelope whose document prints an agreement that was cancelled since it was made
src/server/generation/signing/assert-file-opens.ts — Opens the stored PDF of a document; all of a company's are opened before the first is finalised
src/server/generation/signing/assert-room-for-signers.ts — Refuses more people than one envelope holds, those who always get a copy included, before anything is finalised
src/server/generation/signing/finalise-drafts.ts — Finalises one company's drafts as they were checked; a stop names those already finalised and what to do next
src/server/generation/signing/assert-own-batch.ts — The envelopes of a batch are made only by the person who started it
src/server/generation/signing/fill-batch-envelope.ts — Puts the documents of a batch in its draft envelope, in their order and under the names that were checked
src/server/generation/signing/remake-batch-draft.ts — An empty draft in the place of one of a batch that is in the recycle bin, or whose file is lost, to be made from the same answers
src/server/generation/signing/require-send-rights.ts — Refuses somebody who could not make the envelopes of a batch, before anything of it is done
src/server/generation/signing/seal/seal-part.ts — One part of a seal: its label and a keyed mark of its value
src/server/generation/signing/seal/seal-about.ts — The seal of what a document has beside its text: its name, the version of its template, the letterhead
src/server/generation/signing/seal/seal-live-text.ts — The seal of a live document's text: its words with their standard clauses, every value and everybody listed
src/server/generation/signing/seal/seal-word-text.ts — The seal of a Word file before it is filled: the file and everything it is filled with
src/server/generation/signing/seal/seal-signers.ts — The seal of who signs, in their order
src/server/generation/signing/seal/seal-draft.ts — The seal of a made document as it is stored
src/server/generation/signing/seal/seal-company.ts — The seal of what is about to go into one company's envelope, made anew from what is stored
src/server/generation/signing/seal/changed-since-made.ts — What somebody else changed in a document of which the page has no seal
src/server/generation/signing/seal/letterhead-mark.ts — Stands for the letterhead a page is printed with: its text, images and margins, or none
src/server/generation/signing/seal/id-number-marks.ts — Stands for the ID number behind each record key: a keyed mark, never the number or its hash
src/server/generation/signing/batch-envelope-id.ts — The id of the envelope that takes one company's documents of a batch
src/server/generation/signing/current-batch-envelope.ts — The open envelope of a company's documents of a batch, or the id of the next one once the last is closed
src/server/generation/signing/envelope-left-by-batch.ts — Notes how the batch leaves the envelope it makes and whether it is complete, and tells whether somebody worked in it since
src/server/generation/signing/envelope-state.ts — Names everything staff can set on a draft envelope, to see later whether somebody changed it
src/server/generation/signing/find-batch-envelope.ts — The envelope of one company of a batch, when there is one this person may open
src/server/generation/signing/load-batch-company.ts — One company's documents of a batch this person started, in the order of the batch
src/server/generation/signing/load-sign-people.ts — The people the signature blocks of a company's documents name, one group for each person (contact or ID number), with the email and the address e-signing itself would fill in for them
src/server/generation/signing/load-key-owners.ts — Whose each key of a signature block is: its contact and ID number
src/server/generation/signing/load-keys-in-doubt.ts — The keys of an old document that now mean two people, for whom the signer is asked again
src/server/generation/people/load-old-picks.ts — The picks of one company from an old draft, as they are kept now
src/server/generation/people/load-item-picks.ts — Who was picked for one document of a batch, also of one started before each record had its own key
src/server/generation/drafts/part-draft-picks.ts — Opens an old wizard draft with the people it had
src/server/generation/signing/may-send-for-signing.ts — Whether this person is offered "Create envelope in e-signing"
src/server/generation/signing/openable-emails.ts — The signers as a draft envelope takes them: an email that is not valid yet, or that an earlier signer already has, is left for e-signing to ask for
src/server/generation/signing/plan-signers.ts — Who signs a company's documents, read from the signature blocks they print or from who was picked, and which are only read or still need places
src/server/generation/signing/assert-signers-stand.ts — Refuses to send a letter one of whose own signers has left the company
src/server/generation/signing/typed-people.ts — The email and post typed in a letter about its signers and representatives
src/server/generation/signing/read-started-batch.ts — A batch this person started before, beside what they ask for now
src/server/generation/signing/send-rights.ts — What somebody must be allowed to do to make a batch and its envelopes in e-signing
src/server/generation/signing/set-aside-batch.ts — Takes away a batch none of whose documents was made or touched yet, with its empty drafts
src/server/generation/signing/signing-batch-id.ts — The id of the batch one page makes envelopes of
src/server/generation/drafts/draft-step.test.ts — Property test: a draft of any age opens at a step there is, in the old order
src/server/generation/drafts/find-made-from-draft.ts — The first document made from a saved draft that is gone
src/server/generation/drafts/one-or-count.ts — One name, or how many there are
src/server/generation/signing/envelope-failure.ts — What the page has to know about a company whose envelope was not made: the draft envelope it left, and why it stopped
src/server/generation/signing/envelope-stop.ts — Why a company's envelope was not made, for the page to offer the way on: the reason, the words, and the documents it is about
src/server/generation/signing/open-envelopes-of.ts — The envelope each document is in now: a draft, one half made, one out for signing, or the one it was signed in
src/server/generation/signing/half-made-drafts.ts — The documents each half-made draft envelope was begun for, over one connection
src/server/generation/signing/assert-in-no-other-envelope.ts — Refuses documents that are in another envelope already, and names it
src/server/generation/signing/list-picked-people.ts — The people picked for the lists and questions of one document, who sign it when it has no signature block; companies are left out
src/server/generation/signing/make-batch-envelope.ts — Makes the draft envelope of one company's documents of a batch with e-signing's own functions, once what the page showed is still so. It never sends
src/server/generation/signing/read-setup-seal.ts — The seal of one company's documents as the page shows them now, and of who signs them
src/server/generation/workflow/load-draft-workflow.ts — A made document with those made with it, what each still needs, and the batch its envelope can be made of
src/server/intake/format-new-company-value.ts — The year end and paid-up capital of a proposed company as text
src/server/score/load-score-work-states.ts — How each shown job stands in Score now; never throws, stores nothing
src/server/score/load-score-work-states.test.ts — Tests: right trigger and secret, answered questions not asked, failures say nothing
src/server/score/mark-waiting-turns.ts — Marks open Ask Score questions that stand in line or wait for a person in Score
src/server/score/mark-waiting-turns.test.ts — Tests: only held questions marked, nothing read when none is open
src/server/score/score-work-memory.ts — What Score answered lately in this process: ended for good, the rest for 30 seconds, bounded
src/server/score/score-work-memory.test.ts — Tests for the 30 seconds, ended jobs, shared calls and the bound
src/server/score/prepare-work-asks.ts — How one job after another stands in Score, all within the same 2 seconds
src/server/score/prepare-work-asks.test.ts — Tests for two pages that ask about one job while all places are taken
src/server/score/load-open-score-jobs.ts — The jobs a strip shows: asks in rounds, drops ended ones, at most 10
src/server/score/load-open-score-jobs.test.ts — Tests for the rounds, the 24 hours, the time limit and an older waiting job
src/server/score/call-slots.ts — At most 10 questions to Score at a time, over all pages
src/server/score/call-slots.test.ts — Tests for waiting for a place and giving up in time
src/server/score/read-work-triggers.ts — The triggers that are switched on, by kind, read once for each page
src/server/score/null-after.ts — An answer, or null when it is late
src/server/intake/agent-proposal/proposal-line.ts — The view type: a label and its parts, each text or a name with a link
src/server/intake/agent-proposal/ref-kind.ts — The kinds of record a proposal names by id, and the word for each
src/server/intake/agent-proposal/proposal-keys.ts — The label and form of every known key of a proposal's changes
src/server/intake/agent-proposal/keys-said-another-way.ts — The written list of keys without a row, and where each is said instead
src/server/intake/agent-proposal/proposal-op.ts — What a proposal does, by the name its service gave it
src/server/intake/agent-proposal/key-words.ts — A key or code name as words
src/server/intake/agent-proposal/is-blank-value.ts — Whether a value says nothing
src/server/intake/agent-proposal/plain-days.ts — Days written 2026-12-31 in the app's own texts, as 31 Dec 2026
src/server/intake/agent-proposal/proposal-heading.ts — The heading of an intake item in plain words
src/server/intake/agent-proposal/is-said-another-way.ts — Checks that a listed key really is told elsewhere
src/server/intake/agent-proposal/value-text.ts — One plain value as a person reads it
src/server/intake/agent-proposal/key-look.ts — The label and form of one key, known or not
src/server/intake/agent-proposal/value-lines.ts — The rows of one value, groups and lists included
src/server/intake/agent-proposal/describe-proposal.ts — A proposal's heading and rows, before names are read
src/server/intake/agent-proposal/said-patch-keys.ts — Which keys of a financial correction the reading's rows give in full
src/server/intake/agent-proposal/proposal-about-ref.ts — Whom a proposal is about
src/server/intake/agent-proposal/about-company-name.ts — The company's name when a proposal is about one the person may see
src/server/intake/agent-proposal/ref-readers.ts — How the name behind each kind of id is read, with its permission and link
src/server/intake/agent-proposal/load-ref-parts.ts — Reads the names behind ids: one query a kind, with the person's rights
src/server/intake/agent-proposal/load-proposal-view.ts — One proposal as a person reads it, names included
src/server/intake/agent-proposal/load-proposal-abouts.ts — Whom each proposal of a page is about
src/server/intake/agent-proposal/show-agent-fields.ts — Field rows of a proposal as shown: plain days and the owner's name
src/server/intake/agent-proposal/describe-proposal.test.ts — Tests for tasks, emails, merges, unknown keys and masking
src/server/intake/agent-proposal/describe-proposal.invariants.test.ts — Property tests: nothing in a proposal is hidden
src/server/intake/agent-proposal/proposal-tools-known.test.ts — Every proposal tool is in the written list
src/server/intake/format-new-company-value.test.ts — Tests for the year end and paid-up capital as text
src/server/generation/agreement/load-scope-wordings.ts — The one loader of scope wording: the pinned text, else the pinned Word version read in memory, else the reason and what Setup has now
src/server/generation/agreement/load-scope-docs.ts — The text behind the scopes of work an agreement keeps as HTML, for the parts of their dates
src/server/generation/agreement/load-printed-scopes.ts — The words each service of an agreement prints as its scope of work, also when they come from a Word file
src/server/generation/agreement/read-library-scope.ts — The wording of a scope of work in the library, also when it is a Word file, or why it cannot be read
src/server/generation/agreement/scope-wording-error.ts — The stop for scopes that cannot be printed: names each service, the reason and what to do
src/server/generation/agreement/scope-stand-in-html.ts — The marked blank for a scope that cannot print, in a letter that does not print it
src/server/generation/agreement/letter-scope-problem.ts — Why a letter may not be finalised or sent: a notice, code or a blank for a scope of work, or other wording than its draft agreement has; the file of a Word letter is read too
src/server/generation/agreement/word-letter-problem.ts — What stops a Word letter by its file: a notice in it, or a file that is missing or can't be read
src/server/templates/word-section/read-converted-word.ts — Converts the Word file of a section and keeps the result by checksum
src/server/templates/word-section/read-word-section.ts — A Word section as Oakportal would keep it, or why it cannot be converted; stores nothing
src/server/templates/word-section/read-word-section-state.ts — The same for the page of one section; null when it is no Word file
src/server/templates/word-section/read-version-wording.ts — The wording of a kept version, read from its file when it is a Word one, to compare it
src/server/templates/word-section/word-section-placeholders.ts — The fields of a converted section, with what its record said about them
src/server/templates/word-section/find-scope-section-ids.ts — Which sections are the scope of work of a service or an agreement
src/server/templates/word-section/list-word-sections.ts — The live sections that are still Word files, by name
src/server/templates/word-section/convert-word-section.ts — Convert: a new version in Oakportal's format, the Word one kept in history
src/server/templates/word-section/convert-all-word-sections.ts — Converts every Word section, each by itself, and says how each went
src/server/catalog/list-word-scopes.ts — The scopes of work the catalogue uses that are still Word files, with why one cannot be converted

## src/server/generation/added
src/server/generation/added/added-clashes.ts — The added sections that can go into a document, and why another can't: it asks for something else under a name the document (here) or a section before it has already
src/server/generation/added/load-added-sections.ts — The sections added to a document before it is made, with the library's words read here
src/server/generation/added/arrange-template.ts — A document's template with them, in the document's order

## src/server/templates/clear
src/server/templates/clear/assert-may-bin.ts — The permission for each kind that goes to the recycle bin
src/server/templates/clear/assert-may-clear.ts — Only an owner, signed in, may clear: delete on templates, sections and the recycle bin
src/server/templates/clear/assert-scope-available.ts — Locks the section a service takes as its scope and refuses one that is in the recycle bin
src/server/templates/clear/bin-group-schema.ts — What the audit row of a move together holds, which is the group itself: ids and the moment
src/server/templates/clear/clear-templates.ts — Remove all but…: moves exactly what was shown, worked out again under locks, or nothing
src/server/templates/clear/load-agreement-scopes.ts — The sections service agreements need: their scopes of work, those a Word copy names, and those of a copy they may go back to
src/server/templates/clear/load-agreement-uses.ts — The templates and sections that service agreements, letters and services hold on to, with why
src/server/templates/clear/load-clear-facts.ts — Everything a clearing or a move is worked out from, in one read
src/server/templates/clear/load-draft-templates.ts — The templates each saved draft of a batch names
src/server/templates/clear/load-open-run-templates.ts — The template of each document an automation run still has to make
src/server/templates/clear/lock-everything.ts — Holds automations, presets, templates and sections still for a move, always in one order
src/server/templates/clear/may-clear.ts — Whether Remove all but… is offered
src/server/templates/clear/move-to-bin.ts — Moves one or several templates and sections to the recycle bin together, or none
src/server/templates/clear/read-bin-move.ts — What the question before a move says: what stops it and what points at them
src/server/templates/clear/read-clear-facts.ts — The facts of a clearing for the page and the script
src/server/templates/clear/schemas.ts — Input of a move, a clearing and an undo, and the word to type
src/server/templates/clear/set-deleted-at.ts — Marks rows deleted or not without touching when they were last changed
src/server/templates/clear/undo-bin-group.ts — Brings back what is still in the recycle bin of one move
src/server/templates/clear/read-word-agreements.ts — The Word templates that print a service agreement, and those whose file cannot be read
src/server/templates/clear/write-bin-group.ts — Marks the rows and writes the audit rows: one for each and one for the group

## src/server/recycle-bin (groups)
src/server/recycle-bin/list-bin-groups.ts — What went to the recycle bin together and is still there, newest first

## src/server/generation (gone templates)
src/server/generation/find-gone-templates.ts — Which of some templates cannot be used any more, with name and why
src/server/generation/list-template-problems.ts — Why some templates cannot be made for lack of a section, for automations
src/server/generation/sections/find-missing-sections.ts — The sections a document would lack, by name and why
src/server/generation/sections/newer-template-helps.ts — The version a template has now, when a document can be made from it and not from the text its batch began with
src/server/generation/sections/renew-batch-item.ts — Takes the template of one document of a batch as it is now, with the same answers and people
