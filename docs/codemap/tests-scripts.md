# Tests and scripts

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## scripts
scripts/check-codemap.mjs — Checks that docs/CODEMAP.md and docs/codemap/ list every in-scope file once and no missing file
scripts/check-lines.mjs — Fails if a file exceeds 450 lines of code
scripts/check-one-function.mjs — Fails when a source file declares more than one top-level function or component
scripts/clear-old-build-types.mjs — Before every build: takes away the type files of older builds, which can name pages that are gone
scripts/check-reachable.mjs — Fails when a source file in src or scripts is reached from nothing that runs, or only from tests, unless the allowlist names it
scripts/reachable-allowlist.json — The files and folders the reachability check lets stand, each with the reason
scripts/check-screens.mjs — Playwright visit of every screen at 1440/768/390

## scripts/lib
scripts/lib/count-code-lines.mjs — Counts lines of code, ignoring blanks and comments

## scripts/lib/screens
scripts/lib/screens/check-width.mjs — Visits one screen at one viewport width, screenshots it and reports problems
scripts/lib/screens/concrete-path.mjs — Replaces dynamic route segments with resolved ids ([rid] and [did] use the form that holds them)
scripts/lib/screens/constants.mjs — Shared settings for the screen check (URLs, widths, timeouts, output folder)
scripts/lib/screens/first-line.mjs — First line of an error message
scripts/lib/screens/inspect-page.mjs — Browser-side layout facts for the current page, including crushed duplicate rows
scripts/lib/screens/normalize-entry.mjs — Normalizes a screen-paths entry into an object
scripts/lib/screens/problems-for.mjs — Turns page layout facts into a list of problems
scripts/lib/screens/screenshot-file.mjs — Builds the screenshot file path for a width and path
scripts/lib/screens/sign-in.mjs — Signs in through the login form for the screen check
scripts/lib/screens/visit-paths.mjs — Visits every screen path at one width, optionally signed in, and collects failures

## scripts
scripts/one-function-exceptions.json — Files allowed to hold more than one function
scripts/screen-paths.json — Paths visited by check-screens

## tests/integration
tests/integration/own-fields.test.ts — Integration test: fields made in a template or section asked, renamed, shared and refused
tests/integration/section-for-each.test.ts — Integration test: a numbered section that prints for each person is one row and one heading
tests/integration/actions-company-rename.test.ts — Company rename server action
tests/integration/actions-ssic.test.ts — SSIC list server actions and the picker search
tests/integration/advisory-lock.test.ts — Tests for the advisory lock helper
tests/integration/assign-client-owner.test.ts — Assigning a client owner from Services: scope across services, audit, permission, and which panel the page opens
tests/integration/audit.test.ts — Audit writing tests
tests/integration/auth.test.ts — sign-in, sessions, Argon2 sign-in and bcrypt upgrade, change-password
tests/integration/companies-crud.test.ts — Tests for the company services (contacts gate, owner membership, one-transaction update, deleted-company edits, BigInt cap, date round trip)
tests/integration/company-first-fye.test.ts — First financial year end: saving the year writes a confirmed period
tests/integration/company-name-change.test.ts — Company name change with former names
tests/integration/company-share-capital-edit.test.ts — The share capital card's Edit action changes only the paid-up capital, and refuses a person without companies:update
tests/integration/company-director-fees.test.ts — Directors' fees: add, change, remove, one per year, permissions, and no amount in the audit
tests/integration/company-stage-conflict.test.ts — integration tests for the stage change refusing a stale expected stage
tests/integration/contact-company-details.test.ts — integration tests for company-tied contact details
tests/integration/contact-main-detail-lookups.test.ts — integration tests that company-tied details never count as Main, and e-signing prefers them
tests/integration/esigning-always-cc.test.ts — integration tests for the always-CC setting (two marks at once too) and the CC of new envelopes
tests/integration/esigning-ai-placement.test.ts — integration tests of AI signature placement with a mocked provider: validation, fallback, audit and refusals
tests/integration/esigning-auto-place-overlap.test.ts — integration tests that auto-place never covers a placed box
tests/integration/esigning-auto-sign.test.ts — Integration tests of signing with the saved signature and what is recorded
tests/integration/esigning-document-order.test.ts — integration tests for re-ordering a draft's documents
tests/integration/esigning-draft.test.ts — integration tests for saved signing progress: restore, refusals, who can see it and clean-up
tests/integration/esigning-expiry-sweep.test.ts — integration test that a failing draft sweep does not stop completion retries
tests/integration/esigning-finish.test.ts — integration tests for the finish screen: phases, downloads, code signers and failures
tests/integration/esigning-field-assignments.test.ts — integration tests for who signs what following from the placed fields, old drafts included
tests/integration/esigning-generated-pdf.test.ts — integration tests for adding a generated document without a stored PDF
tests/integration/esigning-list-search-counts.test.ts — Integration: the e-signing tab counts follow the search; Drafts and Needs attention agree with the badge
tests/integration/esigning-match-line.test.ts — Integration: the e-signing search match line is masked and skips removed recipients
tests/integration/esigning-copy-draft.test.ts — Integration: copy as new draft (completed and closed envelopes) and why an envelope is closed; delivery saved as Never, the button action
tests/integration/esigning-follow-up.test.ts — Integration: follow-up details are opt-in; Sent/Completed sort
tests/integration/esigning-list-screen.test.ts — Integration: the list's reminder date agrees with the daily job, Remind on every open envelope with a waiting signer, nothing leaks without the option, sorts and blocked documents
tests/integration/esigning-row-reminder.test.ts — Integration: the list's Remind dialog says who is emailed, why nobody is and whose link to copy, without showing a link
tests/integration/esigning-envelope-page.test.ts — Integration: the envelope page Back and closed notice, a draft opening the wizard, the list notes, renaming a draft, Home on an expired one
tests/integration/esigning-sharepoint-long-id.test.ts — integration tests for long SharePoint IDs and their plain refusal
tests/integration/esigning-signer-contact.test.ts — integration tests for saving a new signer to Contacts and linking every post of an officer
tests/integration/esigning-sign-now.test.ts — Integration tests of the sign-now hand-off and access rules
tests/integration/esigning-signer-sources.test.ts — integration tests for the company's people: several posts in one row, no contacts read, archived contact
tests/integration/esigning-update-signer-contact.test.ts — integration tests for saving a signer's name and email to the contact
tests/integration/forms-builder-choices-rules.test.ts — Integration: rules keep choice values, mapped questions refuse coded lists, choice problems and publishing, safe question removal
tests/integration/forms-review-fixes.test.ts — Test: builder review fixes against the database (ID questions stay encrypted, captions, FAQ items, blank rule answers, summary order, copies, recycle bin)
tests/integration/forms-rules-builder.test.ts — Integration: the question save writes Oakcloud's rule keys, keeps the rest, refuses conflicts, audits and checks permission
tests/integration/forms-rules-public.test.ts — Integration: the real submit and save-draft routes apply each question's rules, defaults and time storage
tests/integration/forms-rules-submit.test.ts — Integration: Made-up form "ZZ UX TEST rules": one question per rule, checked on submit and on a draft save
tests/integration/forms-rules-uploads.test.ts — Integration: per-question upload size, types, several files, removing only one's own file
tests/integration/generated-document-delete.test.ts — Delete rules, permission, recycle bin and restore for generated documents
tests/integration/generated-document-word-edit.test.ts — Saving a Word document edited in the app: both downloads show the edit, and filled fields stop blocking finalise
tests/integration/generated-documents-bulk.test.ts — Bulk actions on generated documents, per-document outcomes
tests/integration/generated-documents-send.test.ts — Starting an envelope from ticked generated documents
tests/integration/generated-documents-zip.test.ts — Zip download of generated documents
tests/integration/list-company-scope.test.ts — Integration: e-signing, services, contacts and generated lists follow a company scope
tests/integration/list-company-scope-pages.test.ts — Integration: those four pages read the header company and show its chip
tests/integration/generated-document-filing.test.ts — generated documents filed to SharePoint: queueing on finalise, routes, nothing queued, no double queue, reopen, upload and large files, clashes, review, list, retry (and its relink audit), one-source rule
tests/integration/generated-document-filing-review.test.ts — a stale filing that changed under the closing is lost, and Retry refuses then
tests/contact-from-form-browser.test.ts — Fill from a form submission in a real Chrome: the list, its search, and where its buttons lead
tests/integration/live-people-browser.test.ts — The people cards and signature blocks of a live document in a real Chrome
tests/integration/agreement-lists.test.ts — The two lists of an agreement's letter from setup to e-signing, and that one never changes the other
tests/integration/agreement-signers.test.ts — Who is asked to sign a service agreement: with and without specimens, somebody who left, somebody twice, a representative without an email
tests/integration/agreement-people.test.ts — The agreement page names whom sending asks to sign; each person once in the form; somebody from the contacts; no letter before it is made
tests/integration/agreement-form-browser.test.ts — The New agreement form in a real Chrome: somebody added from the contacts
tests/integration/agreement-replace-browser.test.ts — The Edit draft card in a real Chrome: somebody the agreement names is gone, and is replaced
tests/integration/agreement-messages-browser.test.ts — Test in Chrome: what the letter and signing cards say, under buttons that keep their height, until the draft changes
tests/integration/row-menu-browser.test.ts — The "…" menu of a table row in a real Chrome: over the rows below, whole, at every width
tests/integration/generated-list-browser.test.ts — The list of generated documents in a real Chrome: the whole title with its date at every width
tests/integration/answers-and-signer-browser.test.ts — In a real Chrome: an effective date in words or as a date, and Enter in the signer form while the officer list loads
tests/integration/agreement-lists-browser.test.ts — The same two cards in a real Chrome, and a table that repeats a row without gaps on the page, in print and in Word
tests/integration/live-people.test.ts — People of a live document through the server: adding, leaving, masks, signature places, letters
tests/integration/left-blank-details.test.ts — What documents of a converted template tell of the empty details of people, when made, edited and restored, and when a condition on one refuses them
tests/integration/sharepoint-filing-review-fixes.test.ts — a company linked in another library, Retry of a closed filing (also when it is closed between Retry's read and write), Retry with SharePoint off, Retry moving a copy to another library, a worn-out filing, the list order and count, migrated filed copies, the envelope page rows and who may Retry them
tests/integration/generated-document-no-writes.test.ts — Integration test: viewing never changes a generated document; signed PDF and signing time, permissions, and staleness after unlock
tests/integration/generation-template-content.test.ts — Integration test: generation from stored-HTML templates, blank pages, Word templates and broken images
tests/integration/is-workspace-member.test.ts — Tests for isWorkspaceMember
tests/integration/contacts-crud.test.ts — Tests for the contact services, merge, reveal permission and short ID numbers
tests/integration/list-duplicate-pairs.test.ts — Tests for the duplicate pair list, scope, permission and master order
tests/integration/list-pages-past-the-end.test.ts — A page past the end of a list shows its last page
tests/integration/microsoft-sign-in.test.ts — integration: Microsoft sign-in start and callback with the fake Graph and a local key (happy path, first link, refusals, rate limit, http/localhost)
tests/integration/microsoft-sign-in-review.test.ts — integration: one connector per workspace, fixed secret choice, Microsoft sessions refused once sign-in is off or unlinked (30 second cache expiry, a workspace switched on later), the tenant guard (saving, switching on or off, making the default; only the connector sign-in would use counts, in this and other workspaces; upper or lower case; other connector types untouched; an old non-GUID connector is not counted), switching workspace, public surface 404, callback refusals (switched off, error, settings changed, bad cookie)
tests/integration/mcp-add-service-proposal.test.ts — integration: add_service_proposal, list_service_catalogue and the add-service applier
tests/integration/mcp-create-company-proposal.test.ts — integration: create_company_proposal, ACRA prefill, clashes and the new-company applier
tests/integration/mcp-get-document.test.ts — integration: get_document returns safe vault document details and refuses a creator who cannot read the vault
tests/integration/mcp-generate-document.test.ts — integration: generate_document and list_templates, with ID-number answers refused
tests/integration/mcp-prepare-envelope.test.ts — integration: prepare_envelope builds a draft with server-resolved signers and never sends
tests/integration/mcp-send-envelope-proposal.test.ts — integration: send_envelope_proposal and the send-envelope applier, including stale drafts
tests/integration/onboarding-approval-flow.test.ts — integration: the real applyProposal for new company, add service and send envelope, with a weak and a full approver
tests/integration/pipeline-choices.test.ts — Both Create task entry points get the same pipeline choices; none without pipeline permission
tests/integration/sharepoint-picker-search.test.ts — the SharePoint file search stays inside the searched folder, and pages its matches
tests/integration/sharepoint-preview-route.test.ts — integration tests for the SharePoint preview route's checks
tests/integration/ssic-list.test.ts — SSIC list services: create, update, archive, search, import, permissions
tests/integration/task-company-required.test.ts — a task needs a company or an explicit internal choice, and does not need a title (schema, service, agent tool, form action)
tests/integration/task-default-title.test.ts — Create task without a title names it "Pipeline - Company"
tests/integration/task-cancel-reopen.test.ts — integration tests for cancelling a task with a reason and reopening it
tests/integration/word-template-agreement.test.ts — Tests for a Word template in agreements, MCP and agent generation
tests/integration/word-template-generation.test.ts — Tests for generating from an Oakcloud Word template, replacing and downloading a template's Word file
tests/integration/vault-counts-follow-search.test.ts — Integration: the vault status counts follow the search and category, not the status
tests/integration/workspace-members.test.ts — Integration tests for listWorkspaceMembers (workspace scope, inactive users)
tests/integration/batch-a-fixes.test.ts — integration tests for the Batch A fixes
tests/integration/esigning-core.test.ts — covers the email-fix rotation and the refused link copy for read-only and agent callers.
tests/integration/esigning-discard-draft.test.ts — Discarding a never-sent draft, and refusing to send an empty envelope
tests/integration/company-uuid-scope.test.ts — A company with a UUID id prefills an envelope and stays picked in the top bar
tests/integration/esigning-fix-resend.test.ts — Fix email and resend, and the signing link audit: every delivery outcome
tests/integration/esigning-other-signatures.test.ts — Other signers' signatures and the sender name on the signing page: who may see them and when, and the session-ended redirect
tests/integration/resolution-signature-blocks.test.ts — Who signs the seeded resolution, and the old one with typed lines, in the real print
tests/integration/esigning-source-changes.test.ts — A document or vault file changed, unlocked or deleted before or after signing, and the names of the files that come back
tests/integration/esigning-decline-voided.test.ts — Declining, voiding and correcting an email at the same moment: whichever comes second changes nothing
tests/integration/esigning-other-answers.test.ts — What earlier signers typed, ticked and dated on a later signer's page, and the line about others still filling in
tests/integration/esigning-deleted-company.test.ts — A draft of a deleted company is not sent, also when the two happen at the same moment
tests/integration/esigning-auto-sign-reads-first.test.ts — One-press signing leads to the ordinary page when others filled in words or ticks (the date of signing alone does not count)
tests/integration/esigning-per-box.test.ts — Each signature and initials box must be applied on its own: finish refusals, saved progress per box and older saved progress
tests/integration/esigning-seed-sign.test.ts — The demo seed's signing step applies every signature box
tests/integration/esigning-flow.test.ts — The signing flow end to end: completion files and recorded mail outcomes, route-level sign, decline before the code, parallel-guess lockout
tests/integration/esigning-page-certificate-id.test.ts — Tests the certificate ID on signed pages and the file check
tests/integration/esigning-completion-mail.test.ts — Completion mails end to end: attachments, one per address, the sender, large files and a failed combined file
tests/integration/esigning-completion-retry.test.ts — Try again on a completion run that really failed: files, mail and audit made; refused while a run holds the claim
tests/integration/esigning-field-answers.test.ts — Refused and accepted signing answers: too long, unticked, does not fit.
tests/integration/esigning-wizard-field-save.test.ts — The wizard's save keeps field names and required choices.
tests/integration/esigning-signer-file.test.ts — integration tests for the signer file access rules (a signer sees only documents where they have a field).
tests/integration/generated-documents-batch-filter.test.ts — Test: the generated list can show only the documents of one batch
tests/integration/has-acra-data.test.ts — Whether a workspace holds ACRA data: tenant scope and permission
tests/integration/mailbox-connector-change.test.ts — saving the connector with another shared mailbox deletes the saved places of the old one
tests/integration/mailbox-own-value-error.test.ts — the real database errors for a too-long message id and a NUL character are recognised as the message's own values
tests/integration/mailbox-sent-copy.test.ts — the Sent Items copy of a client email sent from the app is linked to the row the send wrote: one Communication, with the Outlook link; one row for a send to two contacts; a separate Outlook mail with the same subject keeps its own row
tests/integration/mailbox-sync-retry.test.ts — a database error ends the round without saving the page's place and the email is stored next run; a refused saved link restarts once
tests/integration/mailbox-sync-skip.test.ts — a message whose own values cannot be stored is skipped and counted, the round moves on and the status line says so (a failure is not hidden by the note)
tests/integration/mailbox-sync-stop.test.ts — a sync stops when the mailbox is changed, Read email is switched off (also while a page is being fetched) or its saved places are reset
tests/integration/mailbox-sync-workspaces.test.ts — two workspaces do not touch or block each other; the mailbox sync job skips, survives a failing workspace and sums up
tests/integration/mailbox-sync.test.ts — mailbox sync against the fake Graph: first round, paging, resume, expired link, matching, dedupe, failure, permission, audit
tests/integration/generate-browser.test.ts — Tests: Generate documents in Chrome
tests/integration/generate-overview-browser.test.ts — Tests in Chrome: the overview and its links, what stands beside Generate and when it goes, a new agreement and back to the same batch, who may start one, a bar that keeps its place, 200% zoom, the look at a template
tests/integration/generate-first-screen-browser.test.ts — Tests in Chrome, in the frame of the app: the paper on the first screen of filling in, the table that folds, what is said once, and what counts as opened after a saved draft
tests/integration/generate-reason-seen-browser.test.ts — Tests in Chrome: a Generate that is off has its whole reason on the screen once wherever the person stands, a phone's bar, a saved look, a changed record and a long company name
tests/integration/generate-records-browser.test.ts — Tests in Chrome: records that change while a batch is open are what is made, and Generate says why it stops
tests/integration/generate-agreement-date-browser.test.ts — Tests in Chrome: the agreement's date in Generate documents gives way to no blank, is named when it changed, and a code over the UEN is said
tests/integration/generate-drafts-browser.test.ts — Tests: the draft of Generate documents in Chrome: two windows, failed saves, a reload
tests/integration/generate-again-browser.test.ts — Tests: a draft come back to by Back, Forward or the list shows its newest words
tests/integration/helpers/generate-browser-kit.ts — Generate documents open in Chrome for a test, with the presses and looks its tests share
tests/integration/helpers/mark-old-conversion.ts — Marks a test template as made by the first converter
tests/integration/old-drafts.invariants.test.ts — Property tests: any old draft that opens can be saved unchanged and finalised, and nothing prints unseen
tests/integration/open-points.test.ts — Tests that page, Finalise, envelope, automation and Score say the same of what is open
tests/integration/setup-documents.test.ts — Tests: documents before they are made (integration)
tests/integration/answers-nobody-asks.test.ts — Tests that an answer in a section that is off stops no document, and is checked when the section comes on (integration)
tests/integration/setup-resolutions.test.ts — Test: the resolutions of a document before it is made, and a template's old ones as sections of its list
tests/integration/given-resolutions.test.ts — Resolutions given for a template without a place for them are refused by name on every road
tests/integration/template-publish-guards.test.ts — Publishing never loses words, never lets a section without words through, and names automations that would stop
tests/integration/template-links.test.ts — Tests: a link to a section that can't print is stopped where it is written, and a batch goes on with its template as it is now
tests/integration/template-now-browser.test.ts — Tests in Chrome: a batch with an old text offers the template as it is now and keeps answers and words
tests/integration/setup-agreement.test.ts — Tests: which agreement a document is for, and the true reason when a template gives no document
tests/integration/effective-date.invariants.test.ts — Property tests: the effective date on paper is one the agreement or a person gave; drafts follow their agreement, on screen, in both files and before finalising
tests/integration/setup-documents.invariants.test.ts — Property test: each draft is what its page showed, opened or not
tests/integration/generate-sections-browser.test.ts — Tests: the Sections card in Chrome
tests/integration/document-sections.test.ts — Property and other tests: sections of a document before it is made, and older drafts
tests/integration/draft-sections.invariants.test.ts — Property tests: sections of a made draft, and that a final paper never changes

## tests/integration/helpers
tests/integration/helpers/create-test-workspace.ts — Creates an isolated test workspace
tests/integration/helpers/ask-for-code.ts — Makes a signer of a sent envelope enter a one-time code
tests/integration/helpers/applied-boxes.ts — the posted "on" answers for every signature and initials box of one signer
tests/integration/helpers/keep-fields-off.ts — takes one signer's fields off one document, so that signer does not sign it
tests/integration/helpers/microsoft/add-sign-in-connector.ts — a Microsoft 365 connector with sign-in on or off, default or not (made-up secret)
tests/integration/helpers/microsoft/clear-sign-in-cache.ts — clearSignInCache(): forget the 30 second answer about which workspaces have Microsoft sign-in on
tests/integration/helpers/microsoft/hold-sign-in-lock.ts — holdSignInLock(): a database lock so test files that switch sign-in on run one after the other
tests/integration/helpers/microsoft/begin-sign-in.ts — calls /auth/microsoft/start as a browser would; returns the redirect, state, nonce and flow cookie
tests/integration/helpers/microsoft/call-back.ts — calls /auth/microsoft/callback with a query and the flow cookie
tests/integration/helpers/microsoft/make-signing-key.ts — a made-up RSA key and its public JWK for the fake JWKS
tests/integration/helpers/microsoft/mint-forged-alg-id-token.ts — an id_token naming HS256, alg none, PS256 or RS512 (the last two signed with the tenant key), for the RS256-only test
tests/integration/helpers/microsoft/mint-id-token.ts — signs an id_token with exactly the given claims
tests/integration/helpers/delete-test-workspace.ts — Deletes a test workspace and its rows
tests/integration/helpers/make-draft-document.ts — a draft generated document with a stored PDF, ready to finalise
tests/integration/helpers/make-membership.ts — Membership factory
tests/integration/helpers/make-role.ts — Role factory
tests/integration/helpers/make-user.ts — User factory
tests/integration/helpers/make-workspace.ts — Workspace factory
tests/integration/helpers/person-ctx.ts — Person Ctx builder
tests/integration/helpers/test-db.ts — Loads the db client against the test database
tests/integration/helpers/unique-suffix.ts — Unique test suffix
tests/integration/helpers/delta-handler.ts — fake Graph handler for message delta of any folder: pages, resume by deltatoken, 410, failures
tests/integration/helpers/mail-item.ts — a made-up delta mail item (optional subject and sent time)
tests/integration/helpers/mailbox-address.ts — the shared mailbox address of the mailbox sync tests
tests/integration/helpers/make-mailbox-fixture.ts — Microsoft 365 connector with Read email on, two companies and contacts for the mailbox sync tests
tests/integration/helpers/make-generate-fixture.ts — A workspace with two companies (three directors, a registered address each), three Oakportal templates that share questions, a list of people and a section to tick, and a Word one: what Generate documents needs
tests/integration/helpers/make-resolution-fixture.ts — A resolution template with a preset of two library sections, as Oakcloud's are once converted
tests/integration/helpers/shown-values.ts — What the page of a document that is not made yet shows for these fields: null for a blank, and for one it does not have
tests/integration/helpers/signing-batch-driver.ts — Makes a batch and its envelopes as the page does it, for the person ctx() names
tests/integration/helpers/signing-screen-driver.ts — The hands and eyes of a test on Generate documents: now() names the page, the screen and the person of this moment
tests/integration/batch-envelope-browser.test.ts — Generate, then Create envelope, in a real Chrome: one company, several, blanks, a second tab, a failure, the rights, a phone and the keyboard
tests/integration/batch-envelope-changes-browser.test.ts — The same in Chrome when something changes on the way or an answer is lost: what an envelope holds is what this person had on the screen last
tests/integration/batch-envelope-changes.test.ts — A draft or an envelope changed by somebody else, a Word document beside others, and all finalised or none
tests/integration/batch-envelope-added-person.test.ts — Tests an envelope with one person added and one taken out, to its emails
tests/integration/batch-envelope-halfway.test.ts — A stop while the documents are finalised or put in: what is said, and that pressing again goes on
tests/integration/batch-envelope-not-shown.test.ts — What somebody else changed in a document nobody had on the screen is said first
tests/integration/batch-envelope-orders.invariants.test.ts — Property test through the database: two tabs, changes by others and lost answers in random order; the envelope holds what the page that made it showed
tests/integration/batch-envelope-seal.test.ts — An envelope holds what was sealed: renamed and rewritten drafts, files, rights, and the very file it was made with
tests/integration/agreement-date-seal.test.ts — A letter whose effective date is its agreement's goes from the page to a finalised envelope with that date, or not at all
tests/integration/batch-envelope-stops.test.ts — Each reason a company's envelope is not made, brought about for real, with a way on that succeeds
tests/integration/batch-envelope-ticked.test.ts — An envelope takes the ticked documents alone; half-made and closed ones, and presses from two windows
tests/integration/agreement-letter-choice.test.ts — Which letter of an agreement goes for signing: by template, never by name; its wording, one envelope at the same moment, rights
tests/integration/agreement-letters-listed.test.ts — Property test: which letters of agreements are in the list, counts and search; and what was made for an agreement
tests/integration/person-once-in-lists.test.ts — Two entries are one person only by contact, or by ID number and name: lists, print, e-mails and signers (property test)
tests/integration/one-person-by-number.test.ts — One person by number and name in every list: placeholders and one number under two names join nobody
tests/integration/same-person-question.test.ts — "Same person?" on the server: joined, undone, refused, once at the same moment, by right
tests/integration/same-person-envelopes.test.ts — Drafts made while two entries were one: named before Undo, sent as they are, and a line at the signers until somebody looked
tests/integration/helpers/question-read-whole.ts — What is cut, beside or outside in the questions "Same person?" as Chrome draws them
tests/integration/same-person-browser.test.ts — The whole way of "Same person?" in Chrome: Generate documents, then an envelope whose two signers become one, and Undo
tests/integration/old-people-keys.test.ts — Drafts, batches and documents from before with a key that stood for two entries
tests/integration/never-two-drafts.test.ts — A made document is in one draft envelope at most
tests/integration/batch-envelope-unseen.test.ts — What the page does not show and still stops an envelope: a contact's detail, the letterhead, an ID number behind its mask
tests/integration/place-waiting-fields.test.ts — The boxes of an envelope made without signers are placed once somebody signs, once, with the rights, never over a person's
tests/integration/batch-envelope.test.ts — One draft envelope for each company with its documents, signers and boxes: made once, never sent, finished after half a press
tests/integration/envelope-actions.invariants.test.ts — Property test of the ways on from a stop, and each of them pressed in Chrome

## tests/integration
tests/integration/load-test-env.ts — Points DATABASE_URL at TEST_DATABASE_URL
tests/integration/mail-graph.test.ts — Mail through the Microsoft 365 connector: transport choice, 202, 403, timeout, queued mail, Send a test email
tests/integration/mail-graph-reminders.test.ts — a Graph send that times out counts as sent in the request and signing reminder jobs: one POST over two runs
tests/integration/mail-maybe-sent-branches.test.ts — the "may have been sent" branches of sendEnvelope, remindSigners, resendToRecipient, sendManualRequestReminder and sendStageForm: counted as sent, claim or hour kept, doubt in the audit
tests/integration/mail-graph-round2.test.ts — draft reminder sends once (reservation, FAILED row, maybe-sent), client email and resend after a maybe-sent Graph send, a workspace without Graph stays on the outbox
tests/integration/mail-outbox.test.ts — Outbox and SMTP mail tests
tests/integration/pick-microsoft-365-connector.test.ts — mail, mailbox, SharePoint and calendar all use the same Microsoft 365 connector (default, else the only enabled one)
tests/integration/permissions.test.ts — Permission check tests
tests/integration/rate-limit.test.ts — Tests for rate limiting
tests/integration/run-job.test.ts — Job runner tests
tests/integration/scoped-coverage.test.ts — Checks every business model is covered by the scoped client
tests/integration/scoped-db.test.ts — Workspace scoping tests
tests/integration/acra-sync-workspace.test.ts — Tests the ACRA sync against the test database with fetch mocked: the made-up register, skip, token lock and heartbeat, a taken-over run, purge, empty and shrunk downloads, company updates, failure messages, permission
tests/integration/acra-sync-retry-and-takeover.test.ts — Tests the ACRA sync against the test database with fetch mocked: a full run that loses its lock mid-download, retries after a partial failure, a cut-down file on a forced run, and a first sync that keeps nothing
tests/integration/acra-sync-drop-guard.test.ts — Tests the ACRA sync drop guard against the test database with fetch mocked: one dataset cut down while the total holds (clean run and retry), the allowance, refused then accepted then normal with the audit entry (also on an unchanged date, and for a dataset down to none kept), every drop listed, and a further drop refused in the accepted run
tests/integration/acra-write-batch.test.ts — Tests writeAcraBatch against the test database: a repeated UEN counts once and keeps the last row, rows are stamped with the run id and re-stamped by a later run
tests/integration/acra-company-date-lock.test.ts — Tests the company row is locked before its dates are read, so an earlier date a person is saving shows as the audit entry's before, and a company deleted meanwhile is left alone
tests/integration/backup-acra-mirror.test.ts — Tests that a backup leaves out the ACRA mirror and a restore leaves the current mirror as it is
tests/integration/workspace-restore-older-acra.test.ts — Tests that an older backup that lists the ACRA models previews without them, restores the rest and leaves the current ACRA rows as they are
tests/integration/acra-communication-fixes.test.ts — Tests for ACRA client lookup and communications of deleted companies
tests/integration/shared-crm.test.ts — Tests for ACRA, audit history, communications and relationship services
tests/integration/store-file.test.ts — File storage tests

## tests
tests/own-fields-browser.test.ts — Tests: a field made, renamed, removed and a clash answered in the template editor, in Chrome
tests/search-box-height-css.test.ts — Checks the shared search box is capped at its own height, so a column parent cannot stretch it
tests/setup.ts — Sets TZ to Asia/Singapore, a temp storage folder per test file (removed afterwards) and the property-test seed
tests/contacts-screens-css.test.ts — Checks the layout rules for the duplicate pair row, the purpose ticks and the contact type label.

## tests/integration
tests/integration/forms-field-errors.test.ts — Server messages that land beside their own field (account code, rate, service)
tests/integration/forms-names-settings-responses.test.ts — integration test: unique form names, the save-and-come-back switch, completion against link views, typed company on responses
tests/integration/forms-keep-year-end.test.ts — Edit company keeps the financial year end through a failed save
tests/integration/company-clear-year-end.test.ts — Clearing a year end needs a reason; company verification; company list limited to one company
tests/integration/calendar.test.ts — Tests for business calendars
tests/integration/catalog.test.ts — Tests for service catalog
tests/integration/client-services.test.ts — Tests for client services
tests/integration/deadlines.test.ts — Tests for deadlines
tests/integration/pipelines.test.ts — Tests for pipelines
tests/integration/pipelines-archive.test.ts — tests for duplicating, archiving and unarchiving pipelines (copy, list, audit, permissions, workspace isolation)
tests/integration/rules.test.ts — Tests for deadline rules: versions and publishing
tests/integration/task-waiting-failed.test.ts — Integration tests for marking a task waiting or failed, retry, and the MCP status proposal
tests/integration/tasks.test.ts — Tests for tasks
tests/integration/reconcile-deadlines.test.ts — Reconcile of service deadlines: add, re-date, cancel, idempotence
tests/integration/deadline-proof-route.test.ts — Access rules of the deadline proof download route

## tests/integration/helpers
tests/integration/helpers/make-service-catalog.ts — A family, a variant (annual), a published rule with one required parameter and one FILE milestone, and the link

## tests/seed-work
tests/seed-work/assert-demo-database.test.ts — Tests: the demo seed refuses the live database and a database without the demo workspaces
tests/seed-work/is-ux-form-complete.test.ts — Tests: a half-built made-up form, or one whose upload file is gone, is not whole and is emptied again
tests/seed-work/read-storage-folder.test.ts — Tests: the demo seed always needs --storage and refuses a folder inside the checkout
tests/seed-work/ux-repeat-entries.test.ts — Tests: the made-up repeat responses read back as entries and still pass the submit check
tests/seed-work/pick-stages-to-complete.test.ts — Tests for pickStagesToComplete
tests/seed-work/ux-test-forms-answers.test.ts — Tests: the made-up forms have passable stop blocks, nested options on the right type, import-like settings and answers their own rules accept
tests/seed-work/ux-test-forms-coverage.test.ts — Tests: the made-up UX test forms use every live key and each reads back through the form readers without a dropped key

## scripts/lib/screens
scripts/lib/screens/first-record-id.mjs — Opens a list page and returns the id of the first record link
scripts/lib/screens/read-seed-value.mjs — Reads the first capture of a pattern from a seed file
scripts/lib/screens/resolve-ids.mjs — Finds one real id per record kind for the screenshot run
scripts/lib/screens/resolved-ids.mjs — Holds the ids resolved at run time, keyed by record kind

## Phase 3: documents (vault, requests, templates, generation)

tests/integration/generated-signed-on.test.ts — Generated documents list: signed date only when signed, and only with e-signing read
tests/integration/generation.test.ts — integration tests: batch, validation, comments, permissions
tests/integration/helpers/make-pdf-bytes.ts — builds a made-up PDF for tests
tests/integration/helpers/make-png-bytes.ts — builds a PNG header for tests
tests/integration/helpers/make-vault-user.ts — workspace, member and company fixture
tests/integration/helpers/seed-two-company-lists.ts — one record per list for each of two companies, plus unlinked ones
tests/integration/helpers/self-sign-envelope.ts — Fixture for the sign-now tests: a staff signer's sent envelope
tests/integration/helpers/stroke-png.ts — A drawn stroke as a PNG data URL, for signature tests
tests/integration/helpers/token-of.ts — The token of a signing address
tests/integration/helpers/sign-now-origin.ts — The made-up public address of the sign-now tests
tests/integration/helpers/handoff-url.ts — A sign-now hand-off address for a fixture
tests/integration/helpers/enter-handoff.ts — Opens a hand-off address against the route
tests/integration/helpers/open-sign-session.ts — A browser after a successful hand-off
tests/integration/helpers/press-signing.ts — Posts one of the signing page forms
tests/integration/helpers/notice-of.ts — The notice code of a route redirect
tests/integration/helpers/add-ai-connector.ts — An enabled default AI connector with one enabled model, for the workspace
tests/integration/helpers/make-real-png.ts — A small, fully valid RGB PNG (solid colour) built in memory, so the image can be embedded in a PDF
tests/integration/helpers/make-zip-bytes.ts — builds a zip for DOCX/XLSX test files
tests/integration/requests-flow.test.ts — DB test: create, send, public upload, item received, request resolved, expiry, race
tests/integration/template-data.test.ts — DB test: every catalogue key resolves for a seeded company
tests/integration/templates.test.ts — integration tests for services and PDF render against the test...
tests/integration/template-sections.test.ts — Sections in templates: what is stored, refused and previewed, and for whom
tests/integration/vault-client-link.test.ts — client-link uploads: binding, cancelled requests, agents
tests/integration/vault-documents.test.ts — list, detail, update, tags, links, duplicates, bin, file
tests/integration/vault-upload.test.ts — upload rules, types, duplicates, permissions, file bytes

## Forms and intake (added with the forms and intake build)
tests/integration/forms-builder.test.ts — Integration tests for the builder services
tests/integration/forms-field-layout.test.ts — Integration: width and new row save, other validation keys kept, blank page break label, audit row, forms update permission
tests/integration/forms-public-upload.test.ts — Integration: real multipart upload and submit routes link files to the response
tests/integration/forms-public.test.ts — Integration: save, resume, submit, rate limit, 404, 403
tests/integration/forms-pages.test.ts — Integration: the step route, Continue and Back on a paged public form
tests/integration/forms-pages-flow.test.ts — Integration: paged forms end to end (files, hidden pages, stop blocks, review, failed submit)
tests/integration/forms-pages-review-fixes.test.ts — Integration: pages that appear late, the draft cookie, defaults after page 1, files and rules, a deliberate save, a second submit, file steps and limits
tests/integration/forms-pages-rereview.test.ts — Integration: a carried draft only opens for its own link, Start again, a second Submit, Submit from a form that opens with one visible page, welcome-back, failed and rate-limited steps, a draft saved whole, a hidden second page
tests/integration/helpers/paged-form-shared.ts — Test helper: what the paged-form tests create (workspaces, addresses), the row type and a three-page form
tests/integration/helpers/paged-form-make.ts — Test helper: a made-up published form with rows in a new test workspace
tests/integration/helpers/paged-form-ip-for.ts — Test helper: a fresh made-up address for each post
tests/integration/helpers/paged-form-post-response.ts — Test helper: a real multipart post to the step or submit route
tests/integration/helpers/paged-form-post.ts — Test helper: the address a step or submit post sent the person to
tests/integration/helpers/paged-form-page.ts — Test helper: the hidden page fields sent with Continue or Back
tests/integration/helpers/paged-form-draft-of.ts — Test helper: the stored draft row for a draft token
tests/integration/helpers/paged-form-state.ts — Test helper: the page state the public form shows at an address
tests/integration/forms-carry-draft.test.ts — Integration: carry drafts last a week and stay off the staff lists; a page post keeps other pages
tests/integration/forms-public-logo.test.ts — Integration: the public logo route serves only a shown logo, also for a closed form
tests/integration/forms-public-frame.test.ts — Integration: the closed and thank-you states carry the form's logo and footer choice
tests/integration/forms-imported-rules.test.ts — Integration: imported show or hide rules on submit, draft, page, publish and builder
tests/integration/forms-seed.test.ts — Seed runs twice without duplicates
tests/integration/whole-seed.test.ts — prisma/seed.ts runs to its end on an empty database of its own, twice, with no blank in a document
tests/integration/forms-submit.test.ts — Integration tests for submission, drafts, uploads, links and review
tests/integration/intake-extraction.test.ts — Integration tests, mocked AI provider
tests/integration/intake-bizfile-new-company.test.ts — Integration tests for reading a BizFile as a new company: proposal, approval, existing UEN, clashes (mocked AI)
tests/integration/intake-bizfile-new-company-review.test.ts — Integration tests for correcting a BizFile new company before creating it, the agent duplicate guard and the saved-reading offer
tests/integration/agreements-flow.test.ts — Tests for agreements flow, including the letter's SharePoint filing at activation (its audit entry, planning fails, SharePoint off, insert fails after the commit), the finalise entry naming SharePoint, a draft edit closing it, and the audit wording for a cancelled draft.
tests/integration/billing-ended-service.test.ts — The filing fee of an ended service, and one bill for one filing: ended, paused, archived, two ended services, two runs at once, and properties over any dates and any order of events
tests/integration/fee-edit-keeps-the-rest.test.ts — Editing a fee, default fee or agreement fee keeps currency, custom label, order and tiers, and audits currency and cadence
tests/integration/intake-link-search.test.ts — An intake item is linked by id among records of the same name, past the first list
tests/integration/officers-in-office.test.ts — Every reader of officers on the days around an appointment and a cessation, and the database filter equals isInOffice
tests/integration/billing-engine.test.ts — engine integration tests (9)
tests/integration/billing-seed.test.ts — seed integration test
tests/integration/forms-public-fixes.test.ts — Tests for forms public fixes (this area).
tests/integration/intake-fixes.test.ts — integration tests for ID masking, linking before apply, accept-all and decide locking, and the ID number applier.
tests/integration/link-proposal-record.test.ts — integration tests for linking, permissions, status, workspace scope and audit.
tests/integration/money-coa.test.ts — chart of accounts integration tests
tests/integration/money-fx.test.ts — FX integration tests

## scripts/lib/screens (form children)
scripts/lib/screens/resolve-form-children.mjs — Finds a real form response id and draft id (and their form) for the screenshot run
scripts/lib/screens/skip-unresolved-path.mjs — Skips agreement screen paths when no agreement exists to open.
scripts/lib/screens/error-page-text.mjs — Finds Next.js and app error-page text in a screen, so an error page fails the screen check
tests/integration/admin-identity.test.ts — last-Admin, self-removal, matrix, invite and reset link, suspension tests
tests/integration/agreements-fixes.test.ts — integration tests for the fixes above, and a hand retry after signing being recorded as signed, and the reason needed to activate without signing.
tests/integration/audit-log.test.ts — audit list, filters, paging, redacted detail and export
tests/integration/billing-fixes.test.ts — integration tests for the blockers and should-fix items above
tests/integration/connectors.test.ts — connector services against the database, host check mocked, including the clients folder setting and its audit
tests/integration/home.test.ts — integration tests: ranking, Score flag, permission filtering
tests/integration/home-score.test.ts — Start here Score states (offer, working, draft, manual) and the Score tag, with real rows
tests/integration/mcp-settings.test.ts — MCP and token integration tests
tests/integration/recycle-bin.test.ts — bin list, restore and guarded purge
tests/integration/recycle-bin-details.test.ts — who deleted each bin record and the generated-document detail line
tests/integration/workspace-backups.test.ts — workspace backups; prune test uses scheduled backups
tests/integration/backup-reliability.test.ts — over 50 MB, damaged files, disk errors, failed schedules and their notice, clean-up after a crash
tests/integration/backup-review.test.ts — the last whole backup is kept, damaged files are replaced on restore, full disk, record limit, cut-off and unreadable backups
tests/integration/workspace-settings.test.ts — rename, logo and permissions
tests/integration/review-p56-b.test.ts — review fixes: backups, admin locking, token revocation, invite expiry, Score connect race, Need a fix
tests/role-seeds.test.ts — Seeded role grants: backup and mcp Admin-only, connectors read-only for Manager, Auditor limits
tests/global-setup.ts — Vitest global setup: after the run, deletes test workspaces left by earlier runs
tests/date-boxes-without-today.test.ts — Lists the date boxes with no Today button; fails when one is added or dropped
tests/template-editor-browser.test.ts — The template editor in Chrome: how fields look, the same line breaks as the made page, the toolbar's rows, and the Details card
tests/integration/template-sections-joins.test.ts — Integration: Add section's refusals, headings once, old conversions and old drafts of a template that became a list of sections, and one restored from the bin
tests/template-sections-browser.test.ts — Test in Chrome: the list of a template's sections: switch, drag, arrow keys, menu, add, undo, publish, no sideways scrolling
tests/template-insert-publish-browser.test.ts — Test in Chrome: the Insert menu names each section once, and Publish says which field nobody knows
tests/template-editor-view-browser.test.ts — Test in Chrome: where a field goes in, its card, the size of the pages, the folded list, one row of tools, and nothing under the bars
tests/missing-place-browser.test.ts — Tests in Chrome: the way from a refused draft to the place in its text
tests/template-page-truth-browser.test.ts — Test in Chrome: the template page says only what it did, undoes each step, reads the library again and keeps rows in sight
tests/template-preview-browser.test.ts — Test in Chrome: Preview PDF sends what is on the screen, and the ticks start as the rules decide
tests/library-in-text-browser.test.ts — Tests in Chrome: a section of the library put in a list, a heading or a table, its menu and dialog in three windows, a refused Publish and the fields of an agreement
tests/field-keys-browser.test.ts — Tests in Chrome: the arrow keys, an input method and typing beside a field of a template
tests/switched-off-buttons-browser.test.ts — Test in Chrome: no kind of button changes under the mouse while it is switched off
tests/document-tabs-browser.test.ts — The document tabs in Chrome: 1 to 30 documents from 390 to 1920 px, by mouse, finger and keyboard
tests/made-editor-look-browser.test.ts — The editor of a made draft in Chrome: one card under the tabs of its batch at every width, clear of the switch on a narrow screen, and signers switched under their section
tests/generate-look-browser.test.ts — Step 3 of Generate documents in Chrome: one card for the document, signers switched under their section, and the overview as the way to another document
tests/envelope-dialog-browser.test.ts — The dialog before an envelope is made, in Chrome: ticks, what is sent, retries, and four window sizes
tests/envelope-names-browser.test.ts — The envelopes card of a document in Chrome: whole names, clear of the pill
tests/foot-bars-browser.test.ts — The foot menu and every bar over it in Chrome, at 200% zoom, on phones and tablets
tests/signing-other-answers-browser.test.ts — What an earlier signer filled in stands inside its box, in Chrome
tests/intake-asked-browser.test.ts — An intake link shows its item at once at every width, above the list where the two do not fit beside each other, in Chrome
tests/intake-link-browser.test.ts — Links an intake item to a company and contact found by search, by id, in Chrome
tests/long-words-on-screen-browser.test.ts — Long company names in Billing and the publishing card, measured in Chrome at three widths
tests/officers-in-office-rule.test.ts — Static check: no reader filters officers on the stored isCurrent flag by itself
tests/bizfile-upload-browser.test.ts — Upload BizFile in Chrome: a file dropped or chosen, before or after the company, is sent once and with its company
tests/select-after-save-browser.test.ts — A select shows the saved choice after saving twice, in Chrome, for every way a staff form saves
tests/section-library-browser.test.ts — The list and the page of the section library in Chrome: long names, Used in on a small screen, and a section kept only as HTML
tests/officer-end-date-browser.test.ts — Remove end date on the Officers card, in Chrome
tests/envelope-signers-browser.test.ts — The signers and copies of an envelope in Chrome from 390 to 1440 px: nothing wider than its box, no words over each other, no menu cut off
tests/no-native-date-inputs.test.ts — Fails when a native date input appears anywhere except the public form's date box (the calendar is our own)
tests/no-stray-checkboxes.test.ts — Fails when a new checkbox appears: on/off settings use TogglePill
tests/no-raw-codes-in-ui.test.ts — Fails when an ALL_CAPS code is written as visible text in a component

## scripts/migration/fixture
scripts/migration/fixture/create-fixture-db.ts — Creates oakcloud_fixture on Oakportal's container (127.0.0.1:5434) and applies
scripts/migration/fixture/seed-fixture.ts — Seeds made-up Oakcloud-shaped data into oakcloud_fixture (127.0.0.1:5434)
scripts/migration/fixture/make-oakcloud-backup.ts — CLI that writes .tmp/fixture.oakbackup from oakcloud_fixture

## scripts/migration/fixture/lib
scripts/migration/fixture/lib/apply-fixture-schema.ts — Applies the generated DDL to oakcloud_fixture in one transaction
scripts/migration/fixture/lib/assert-fixture-empty.ts — The seed only writes into an empty fixture
scripts/migration/fixture/lib/assert-fixture-url.ts — Guard for every connection the fixture scripts make: only oakcloud_fixture on
scripts/migration/fixture/lib/count-fixture-rows.ts — Exact row count for every table in the public schema, in name order
scripts/migration/fixture/lib/count-public-tables.ts — Number of base tables in the public schema of the connected database
scripts/migration/fixture/lib/encode-value.ts — Turns one JS value into a pg parameter: undefined is null, plain objects become JSON text
scripts/migration/fixture/lib/ensure-fixture-database.ts — Creates oakcloud_fixture if missing
scripts/migration/fixture/lib/fixture-config.ts — connection settings for creating and dropping the fixture database
scripts/migration/fixture/lib/fixture-ids.ts — Shared, deterministic ids and dates for the made-up fixture
scripts/migration/fixture/lib/fixture-paths.ts — paths of the fixture folder and its .tmp files
scripts/migration/fixture/lib/fixture-public-tables.ts — Table count of the fixture, read with a short-lived connection
scripts/migration/fixture/lib/generate-schema-sql.ts — Generates the full CREATE script from the schema copy with prisma migrate diff
scripts/migration/fixture/lib/hash-fixture-password.ts — The made-up password every fixture user shares
scripts/migration/fixture/lib/insert-rows.ts — Inserts rows with one parameterised INSERT
scripts/migration/fixture/lib/make-sample-pdf.ts — Makes a tiny PDF: one page per entry in pages, each entry a list of text lines
scripts/migration/fixture/lib/open-client.ts — Opens a pg client
scripts/migration/fixture/lib/write-fixture-upload.ts — Writes bytes to .tmp/uploads/<storageKey> and returns the sha256 hex digest
scripts/migration/fixture/lib/write-prisma-diff-inputs.ts — copies the Oakcloud schema so prisma migrate diff can build the fixture DDL

## scripts/migration/fixture/seed
scripts/migration/fixture/seed/company-data.ts — Eight made-up companies
scripts/migration/fixture/seed/contact-data.ts — Made-up people and one corporate contact
scripts/migration/fixture/seed/seed-audit.ts — A handful of audit rows that point at the seeded records
scripts/migration/fixture/seed/seed-billing.ts — One billing occurrence per fee line: billed, open, waived
scripts/migration/fixture/seed/seed-client-services.ts — Client services (one per company and variant) and one fee line each
scripts/migration/fixture/seed/seed-communications.ts — Two client requests and four emails on Kopi Lane and Harbourline (all made up)
scripts/migration/fixture/seed/seed-companies.ts — The eight companies and their registered-office addresses
scripts/migration/fixture/seed/seed-company-records.ts — Former names, officers, shareholders, share capital, charges, contact links and staff assignments
scripts/migration/fixture/seed/seed-contacts.ts — Contacts and their email and phone details
scripts/migration/fixture/seed/seed-deadlines.ts — Service cycles and deadline occurrences
scripts/migration/fixture/seed/seed-documents.ts — Three source documents; each PDF is written under .tmp/uploads at the stored key
scripts/migration/fixture/seed/seed-esigning.ts — One completed two-signer envelope with fields, values, an event chain and issued PDFs
scripts/migration/fixture/seed/seed-forms.ts — A published intake form, three fields, two submissions and one uploaded placeholder file
scripts/migration/fixture/seed/seed-generated-documents.ts — One made-up template and two generated documents (one draft, one finalised)
scripts/migration/fixture/seed/seed-identity.ts — Tenant, roles, permissions, made-up staff users and their role links
scripts/migration/fixture/seed/seed-service-catalog.ts — Service families, variants with fee templates, a calendar, and two deadline rules with published versions

## scripts/migration/migrate/cli
scripts/migration/migrate/cli/parse-args.ts — uses isWorkspaceSlug
scripts/migration/migrate/cli/is-workspace-slug.ts — checks a workspace slug
scripts/migration/migrate/cli/parse-import-args.ts — parses --backup and --dry-run, refuses password arguments

## scripts/migration/migrate/context
scripts/migration/migrate/context/types.ts — MigrationContext now holds a SourcePort and a files port
scripts/migration/migrate/context/build-migration-context.ts — builds a fresh per-workspace context

## scripts/migration/migrate/engine
scripts/migration/migrate/engine/check-unique.ts — finds the target row that already holds a spec's unique values
scripts/migration/migrate/engine/coerce-for-column.ts — Converts one value to the form Prisma takes for its target column
scripts/migration/migrate/engine/copy-table.ts — Copies one Oakcloud table into its Oakportal model
scripts/migration/migrate/engine/delegate-for.ts — The raw Prisma delegate for a model, typed by the few calls the importer makes
scripts/migration/migrate/engine/empty-result.ts — an empty module result (no rows read, written or skipped)
scripts/migration/migrate/engine/enum-labels.ts — Labels of a Postgres enum type, cached for the run
scripts/migration/migrate/engine/merge-results.ts — Combines the results of the parts of one module into one result
scripts/migration/migrate/engine/prepare-row.ts — Turns one source row into a target row or a skip; a row of this workspace that loses a parent is reported as a warning
scripts/migration/migrate/engine/read-source-rows.ts — reads one mapped table through SourcePort and returns rows under field names
scripts/migration/migrate/engine/resolve-parent.ts — Finds the target id of a parent row
scripts/migration/migrate/engine/run-specs.ts — Runs the table specs of one module in order, so parents come before their children
scripts/migration/migrate/engine/target-columns.ts — Column facts for one Oakportal table, read from the database so the importer follows the live schema
scripts/migration/migrate/engine/types.ts — shared types of the import engine (table specs, target columns, results)
scripts/migration/migrate/engine/write-target-row.ts — Creates the row, or updates the row the key fields already find in this workspace

## scripts/migration/migrate/files
scripts/migration/migrate/files/import-source-file.ts — copies a source file through the files port

## scripts/migration/migrate/modules/audit
scripts/migration/migrate/modules/audit/audit-specs.ts — The audit trail and the communication log (changes copied as they are)
scripts/migration/migrate/modules/audit/migrate-audit.ts — Audit trail and communication log

## scripts/migration/migrate/modules/crm
scripts/migration/migrate/modules/crm/crm-specs.ts — Companies, contacts and their links, each table after those it links to
scripts/migration/migrate/modules/crm/migrate-crm.ts — CRM: companies, contacts, officers, shareholders, charges and their links

## scripts/migration/migrate/modules/docs
scripts/migration/migrate/modules/docs/docs-generation-specs.ts — Generated documents with their comments, drafts and generation batches
scripts/migration/migrate/modules/docs/docs-specs.ts — Document templates, sections, the vault and client requests
scripts/migration/migrate/modules/docs/docs-vault-extra-specs.ts — Vault extras that point at documents: tags on documents, links between documents, duplicate decisions, the state
scripts/migration/migrate/modules/docs/link-comment-parents.ts — links comment parents using readTable
scripts/migration/migrate/modules/docs/migrate-docs.ts — Documents: templates, generated documents, the vault, client requests

## scripts/migration/migrate/modules/esigning
scripts/migration/migrate/modules/esigning/esigning-more-specs.ts — Signed PDF copies as SIGNED_DOCUMENT artifacts (R16), SharePoint filings (history only) and email deliveries with their
scripts/migration/migrate/modules/esigning/esigning-specs.ts — E-signing envelopes
scripts/migration/migrate/modules/esigning/migrate-esigning.ts — E-signing: envelopes, documents, recipients, events, issued certificates and field values

## scripts/migration/migrate/modules/forms
scripts/migration/migrate/modules/forms/forms-specs.ts — Forms and their responses, option lists copied before the questions that use them
scripts/migration/migrate/modules/forms/migrate-forms.ts — Forms: definitions, options, responses and uploaded answers

## scripts/migration/migrate/modules/identity
scripts/migration/migrate/modules/identity/grant-translation.ts — Oakcloud permission resources (src/lib/rbac.ts) and the Oakportal resources they become
scripts/migration/migrate/modules/identity/identity-role-specs.ts — table specs for custom roles
scripts/migration/migrate/modules/identity/identity-specs.ts — Users are global: an existing account with the same email is kept as it is and only linked to this workspace
scripts/migration/migrate/modules/identity/migrate-identity.ts — Identity: users (matched by email), custom roles and their grants, then each user's membership in the target workspace
scripts/migration/migrate/modules/identity/migrate-memberships.ts — memberships joined in memory from three reads
scripts/migration/migrate/modules/identity/migrate-role-grants.ts — role grants joined and sorted in memory from three reads
scripts/migration/migrate/modules/identity/role-rank.ts — Highest role first (D-15): a user with several workspace roles keeps the first one in this list
scripts/migration/migrate/modules/identity/translate-grant.ts — One Oakcloud grant (resource, action) as the Oakportal grants it becomes, or null when it has no equivalent
scripts/migration/migrate/modules/identity/compare-strings.ts — string comparison for in-memory sorting

## scripts/migration/migrate/modules/money
scripts/migration/migrate/modules/money/account-code-rule.ts — rule: a live account keeps its code (D-09)
scripts/migration/migrate/modules/money/migrate-money.ts — live account codes through readTable
scripts/migration/migrate/modules/money/money-specs.ts — Exchange rates, the chart of accounts, service agreements and billing

## scripts/migration/migrate/modules
scripts/migration/migrate/modules/registry.ts — list of import modules in dependency order
scripts/migration/migrate/modules/scope-models.ts — Every Prisma model some module copies

## scripts/migration/migrate/modules/setup
scripts/migration/migrate/modules/setup/migrate-setup.ts — counts shared connectors through readTable
scripts/migration/migrate/modules/setup/setup-specs.ts — Setup: connectors (secrets re-encrypted, R10), their models and usage, the letterhead and company SharePoint folders

## scripts/migration/migrate/modules/work
scripts/migration/migrate/modules/work/link-current-versions.ts — links rule versions using readTable
scripts/migration/migrate/modules/work/migrate-work.ts — Work: service catalogue, calendar, deadline rules, client services, deadlines and task pipelines
scripts/migration/migrate/modules/work/work-specs.ts — Service catalogue, business calendar, deadline rules, client services and their deadlines
scripts/migration/migrate/modules/work/work-task-specs.ts — Task pipelines and the tasks that run through them

## scripts/migration/migrate/report
scripts/migration/migrate/report/build-report.ts — builds the run report (counts, ids and reasons only)
scripts/migration/migrate/report/gaps.ts — connector gap text no longer mentions SOURCE_ENCRYPTION_KEY
scripts/migration/migrate/report/render-markdown.ts — Markdown version of the report, for people to read after a run
scripts/migration/migrate/report/write-report.ts — Writes scripts/migration/reports/<timestamp>.json and .md
scripts/migration/migrate/report/oakcloud-import-report.ts — OakcloudImportReport types

## scripts/migration/migrate/rules
scripts/migration/migrate/rules/build-connector-config.ts — Turns Oakcloud's credentials and settings into the settings Oakportal stores for that connector type, and checks them
scripts/migration/migrate/rules/cents-rule.ts — Money: a Decimal amount column in Oakcloud becomes an integer cents column in Oakportal
scripts/migration/migrate/rules/connector-rules.ts — Field rules for Connector rows after shapeConnectorRows has added the _type, _provider and _configEncrypted fields
scripts/migration/migrate/rules/connector-target.ts — Oakcloud providers that Oakportal has a connector for
scripts/migration/migrate/rules/document-file-rules.ts — Page images and derived files are copied with their bytes (D-16)
scripts/migration/migrate/rules/envelope-queue-rules.ts — An envelope is copied as history: its background work (PDF run, auto-filing) is cleared so no job restarts it, and its
scripts/migration/migrate/rules/global-id-rule.ts — Rows Oakcloud shares between tenants (no tenant id) get a per-workspace id, so each workspace keeps its own copy
scripts/migration/migrate/rules/id-number-rules.ts — The four stored ID-number columns, all derived from one plain Oakcloud column
scripts/migration/migrate/rules/is-unfinished-status.ts — A queue status that some Oakportal job would pick up again (send the mail, upload the file, retry)
scripts/migration/migrate/rules/letterhead-image-key.ts — The storage key behind a letterhead image address, or null when it is not a file Oakcloud stored itself (an external
scripts/migration/migrate/rules/neutral-batch-item-rules.ts — A batch item that was still generating when Oakcloud was read is marked FAILED and its claim cleared, so nothing resumes
scripts/migration/migrate/rules/queue-rules.ts — Rules for a queue-like table (email deliveries, SharePoint filings): unfinished rows become FAILED_PERMANENT with a
scripts/migration/migrate/rules/request-token.ts — rule: client requests get new link tokens (D-10)
scripts/migration/migrate/rules/shape-connector-rows.ts — shapes connector rows via source.openSecret, skipping locked ones with a reason
scripts/migration/migrate/rules/shape-extraction-rows.ts — latest extraction per document, read through readTable
scripts/migration/migrate/rules/shape-letterhead-rows.ts — Works out the stored-file key behind each letterhead image address
scripts/migration/migrate/rules/shape-signed-copy-rows.ts — derives signed-copy artifacts from two readTable reads
scripts/migration/migrate/rules/uen-rule.ts — field rule: UEN normalised to upper case without spaces or dashes

## scripts/migration/migrate
scripts/migration/migrate/run.ts — legacy fixture-database migration CLI on the shared per-workspace function

## scripts/migration/migrate/source-map
scripts/migration/migrate/source-map/source-crm.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-docs-more.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-docs.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-esigning-more.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-esigning.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-forms.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-identity.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-map-types.ts — One Oakcloud table: its database name and the database column behind each scalar Prisma field
scripts/migration/migrate/source-map/source-money.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-setup.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/source-work.ts — Oakcloud source tables and columns, generated from prisma/schema.prisma (field -> database column)
scripts/migration/migrate/source-map/target-relations.ts — Oakportal foreign keys to a parent row, generated from prisma/schema/*.prisma (child model -> field -> parent model)

## scripts/migration/migrate/source
scripts/migration/migrate/source/pick-source-tenant.ts — picks one tenant using listSourceTenants
scripts/migration/migrate/source/source-connection.ts — The source is read through one connection and one read-only transaction; it is never written
scripts/migration/migrate/source/source-url-guard.ts — allow-list of one: the fixture database on 127.0.0.1 or localhost, port 5434

## scripts/migration/migrate/target
scripts/migration/migrate/target/ensure-workspace.ts — finds a workspace by slug or id and returns its slug
scripts/migration/migrate/target/target-client.ts — the Oakportal database client for the importer

## scripts/migration/migrate/transform
scripts/migration/migrate/transform/cents.ts — Converts a decimal money amount (a string or number from Postgres) to integer cents, rounding half up at two places
scripts/migration/migrate/transform/date-only.ts — The Singapore calendar day ("YYYY-MM-DD") of a stored value
scripts/migration/migrate/transform/decrypt-source-secret.ts — Oakcloud's layout (src/lib/encryption.ts): AES-256-GCM, key = SHA-256 of the ENCRYPTION_KEY text, value = "iv:tag:data"
scripts/migration/migrate/transform/enum-value.ts — Keeps an enum value only if the target enum has it
scripts/migration/migrate/transform/id-number-fields.ts — Turns an Oakcloud plain ID number into the Oakportal stored form: encrypted, masked parts and the keyed hash
scripts/migration/migrate/transform/normalize-uen.ts — Oakportal keys a company by its UEN with spaces and dashes removed and upper case, so the import does the same
scripts/migration/migrate/transform/pg-array.ts — Parses a Postgres array literal ("{a,b}") that the driver returned as text, such as an enum array
scripts/migration/migrate/transform/reencrypt-source-secret.ts — re-encrypts plain secret text under Oakportal's key
scripts/migration/migrate/transform/storage-id.ts — Deterministic id for a row or file copied from Oakcloud: the same source key in the same workspace always gives the

## scripts/migration/verify/compare
scripts/migration/verify/compare/check-id-number.ts — Checks one stored ID number against its source without printing either value
scripts/migration/verify/compare/compare-counts.ts — Count checks for one table against the migrator's last report: rows read, rows written, rows skipped
scripts/migration/verify/compare/compare-fields.ts — compares expected and stored field values for one row
scripts/migration/verify/compare/mask-shown-text.ts — For --show-masked: masks emails (j***@domain) and ID-number shapes (S****567A), cuts text to 120 characters
scripts/migration/verify/cli/split-verify-args.ts — Takes the opt-in --show-masked flag out of the verify arguments
scripts/migration/verify/context/verify-context.ts — The migrator context plus the verify-only showMasked setting
scripts/migration/verify/compare/display-value.ts — The text a report shows for a value
scripts/migration/verify/compare/normalize-value.ts — One comparable text per value: instants by time, decimals without trailing zeros (12.50 is 12.5), JSON with sorted
scripts/migration/verify/compare/stable-json.ts — JSON text with object keys sorted, so equal JSON values always give the same text
scripts/migration/verify/compare/values-match.ts — True when the expected value and the stored value are the same after normalising

## scripts/migration/verify/context
scripts/migration/verify/context/build-verify-context.ts — verify context takes a SourcePort and a files port
scripts/migration/verify/context/load-target-workspace.ts — The Oakportal workspace for the slug

## scripts/migration/verify/decide
scripts/migration/verify/decide/exit-code-for.ts — 1 when any finding is unexpected (including a check that could not run), otherwise 0
scripts/migration/verify/decide/is-unexpected.ts — decides whether a finding needs a person's attention

## scripts/migration/verify/expected
scripts/migration/verify/expected/build-expected-row.ts — The row the migrator would write for this source row, built the same way as its prepareRow but without any write,
scripts/migration/verify/expected/is-not-compared.ts — Fields never compared: tokens (new on every run) and the migrator-set update time
scripts/migration/verify/expected/is-secret-field.ts — Values never printed in a report: ID numbers and their parts, hashes, ciphertext, tokens, passwords and secrets

## scripts/migration/verify/files
scripts/migration/verify/files/check-file-rule.ts — file check uses ctx.files
scripts/migration/verify/files/check-row-files.ts — Every file reference of one row, checked in the order the spec lists them
scripts/migration/verify/files/check-stored-file.ts — Checks one StoredFile against its source file: the row (workspace, SHA-256, size) and the bytes the storage provider
scripts/migration/verify/files/read-source-file-hash.ts — hashes a source file via the files port

## scripts/migration/verify/output
scripts/migration/verify/output/build-verify-report.ts — The whole verification result: summary, one line per table, every finding and the expected differences
scripts/migration/verify/output/expected-differences.ts — Rows that are skipped on purpose (the report and the mapping agree), with their reasons and row-level warnings
scripts/migration/verify/output/render-verify-markdown.ts — The Markdown copy of the verification report
scripts/migration/verify/output/report-types.ts — report types
scripts/migration/verify/output/summarize-verification.ts — Totals for the report header and the exit code
scripts/migration/verify/output/write-verify-report.ts — Writes scripts/migration/reports/verify-<timestamp>.json and .md

## scripts/migration/verify/reports
scripts/migration/verify/reports/list-migrator-reports.ts — Migrator report names are ISO timestamps
scripts/migration/verify/reports/merge-expectations.ts — Each table takes its numbers from the newest migrator report (entries are newest first) that has it

## scripts/migration/verify
scripts/migration/verify/run.ts — legacy fixture verify CLI on the shared verify function
scripts/migration/verify/types.ts — Shared shapes for the verification tool

## scripts/migration/verify/specs
scripts/migration/verify/specs/all-table-specs.ts — Every table spec the migrator runs, in the migrator's module order
scripts/migration/verify/specs/field-compare-tables.ts — Tables compared field by field: companies, contacts, officers, shareholders, deadlines, client services, billing

## scripts/migration/verify/table
scripts/migration/verify/table/check-row-id-number.ts — The ID number of a row: its stored ciphertext is decrypted and checked against the source
scripts/migration/verify/table/count-skip.ts — Records a source row that the mapping skips, with its reason
scripts/migration/verify/table/empty-table-verification.ts — A table's verification before any row is looked at
scripts/migration/verify/table/ignored-fields.ts — fields the verification does not compare
scripts/migration/verify/table/process-row.ts — Verifies one source row: whether the mapping writes it, whether the workspace holds it, and its fields, ID number and
scripts/migration/verify/table/verify-memberships.ts — Memberships are derived (one per user, highest role), not copied row by row, so only the count is checked
scripts/migration/verify/table/verify-table.ts — not-checked note says "no files source"

## scripts/migration/verify/target
scripts/migration/verify/target/count-workspace-rows.ts — Rows of one table in the workspace
scripts/migration/verify/target/find-target-row.ts — The stored row a source row maps to: found by its key fields (the id unless the spec names others)
scripts/migration/verify/target/load-live-account-codes.ts — live account codes through SourcePort

## tests/integration
tests/integration/intake-agent-appliers.test.ts — integration tests: approving agent task and document-request proposals (recipients listed, none mailed unlisted)
tests/integration/mcp-score-follows-switches.test.ts — the Score connection token follows the switches, hand-made and revoked tokens do not (1 test)
tests/integration/mcp-server.test.ts — integration tests for the endpoint (11 tests)

## tests/migration
tests/migration/fake-source-port.ts — An in-memory Oakcloud source for tests
tests/migration/spec-order.test.ts — Fails if any import table is copied before a table it links to
tests/migration/import-keeps-linked-rows.test.ts — A first import keeps list-linked questions and contact notes, and warns when one is lost
tests/migration/restore-dropped-rows.test.ts — The repair previews, adds only what is missing, and changes nothing on a second run
tests/migration/restore-dropped-error-text.test.ts — a database error is printed as its code only
tests/migration/restore-dropped-order.test.ts — The repair places questions by neighbours, refuses broken ones and counts lost parents
tests/migration/restore-dropped-args.test.ts — The repair command writes only with --yes and refuses both flags at once
tests/migration/restore-dropped-find.test.ts — The repair never prints the value a failed conversion quotes
tests/migration/account-code-and-arrays.test.ts — tests for migration account code and arrays
tests/migration/cents.test.ts — tests for migration cents
tests/migration/date-only.test.ts — tests for migration date only
tests/migration/enum-and-uen.test.ts — tests for migration enum and uen
tests/migration/id-number-fields.test.ts — tests for migration id number fields
tests/migration/parse-args.test.ts — tests for migration parse args
tests/migration/source-url-guard.test.ts — allow-list cases, no override

## tests/migration/verify
tests/migration/verify/compare-counts.test.ts — compare counts
tests/migration/verify/compare-fields.test.ts — compare fields
tests/migration/verify/show-masked.test.ts — Tests for --show-masked: text masking, displayValue, compareFields and the flag split
tests/migration/verify/display-value.test.ts — display value
tests/migration/verify/exit-code-for.test.ts — exit code for
tests/migration/verify/merge-expectations.test.ts — merge expectations
tests/migration/verify/normalize-value.test.ts — normalize value

## scripts/migration/fixture/lib
scripts/migration/fixture/lib/fixture-source-key.ts — The made-up stand-in for Oakcloud's ENCRYPTION_KEY, kept in the git-ignored .tmp folder
scripts/migration/fixture/lib/oakcloud-encrypt.ts — Encrypts text the way Oakcloud's src/lib/encryption.ts does: AES-256-GCM, key = SHA-256 of the key text,

## scripts/migration/fixture/seed
scripts/migration/fixture/seed/seed-esigning-extras.ts — A second envelope document with a signed copy but no issued artifact (R16), SharePoint filings and email deliveries
scripts/migration/fixture/seed/seed-generation-extras.ts — Comments (the reply's id sorts before its parent), a draft, and one generation batch with a finished item and
scripts/migration/fixture/seed/seed-setup-connectors.ts — A 1 x 1 PNG, the made-up letterhead logo
scripts/migration/fixture/seed/seed-setup-roles.ts — A custom role with grants that need translating (manage overlapping read, export, and one resource Oakportal does not ha
scripts/migration/fixture/seed/seed-vault-extras.ts — Processing records for the three vault documents, with a tag, a link, a duplicate decision, state events and extractions

## scripts/migration/verify/compare
scripts/migration/verify/compare/id-finding.ts — The finding for an ID number that does not match
tests/integration/ask-score-answers.test.ts — DB-backed tests for post_score_reply (store, replace, other workspace, wrong kind, no mcp:read, sensitive text, audit) and the asker-only question list (agents refused) and the asker-only question list
tests/integration/ask-score-history.test.ts — DB-backed tests for Clear (own rows only, audit count), the window's 20 not-hidden questions, Earlier questions (hidden included, search, paging) and the Markdown and CSV downloads (own rows only, quoting, formulas, filename, signed out)
tests/integration/score-triggers.test.ts — DB-backed tests for save, hand, ask (recordId is the question id), refusals and redaction, with fetch stubbed.

## scripts/migration (close-out)
scripts/migration/migrate/engine/cached-columns.ts — Target table columns, read once per run and cached
scripts/migration/migrate/engine/claim-unique.ts — Records the unique values of a written row so later duplicates find it
scripts/migration/migrate/engine/error-code.ts — Prisma error code for a failed row, never the message
scripts/migration/migrate/engine/find-duplicate.ts — Finds the earlier row of this run that holds the same unique values
scripts/migration/migrate/engine/note-unmapped.ts — One warning per table for nullable target columns the source lacks
scripts/migration/migrate/engine/remember-copied.ts — Remembers the target id of a copied source row for later foreign keys
scripts/migration/migrate/engine/skip-row.ts — The prepared-row result type (skip with reason, or data and notes) and the skip helper
scripts/migration/migrate/engine/unique-key.ts — Builds the key text for a row's unique field values
scripts/migration/migrate/files/refresh-stored-file.ts — Refreshes an existing StoredFile row (hash, size) and re-puts missing or different bytes
scripts/migration/migrate/rules/is-newer-extraction.ts — True when one extraction row is newer than another
scripts/migration/migrate/rules/load-connector-model-ids.ts — enabled connector model ids through readTable
scripts/migration/migrate/rules/request-token-rules.ts — Field rules for document-request tokens (hash kept, clear token dropped)
scripts/migration/migrate/rules/text-or-empty.ts — Text of a value, or an empty string when it is null
scripts/migration/migrate/source-map/source-forms-more.ts — Oakcloud source table and column map for the remaining forms tables
scripts/migration/migrate/source/is-fixture-target.ts — True only for the made-up fixture database on 127.0.0.1 port 5434
scripts/migration/migrate/source/same-database.ts — True when two checked connection targets are the same database (loopback names count as one)
scripts/migration/migrate/source/source-target.ts — Parsed host, port and database name of a source URL, for the guard checks
scripts/migration/migrate/transform/number-to-plain.ts — Writes a number as plain digits, without exponent notation
scripts/migration/migrate/transform/to-day-key.ts — The Singapore calendar day (YYYY-MM-DD) of a stored value
scripts/migration/verify/expected/resolve-parent-id.ts — Target id of a parent row in the workspace, or null
scripts/migration/verify/files/required-file-problem.ts — required-file check uses ctx.files
scripts/migration/verify/target/model-finder.ts — Read-only raw Prisma delegate lookup by model
tests/migration/connector-shape.test.ts — Tests for the connector config shaping rules
tests/migration/grant-translation.test.ts — Tests for translating Oakcloud role grants into Oakportal permissions
tests/migration/source-secret.test.ts — re-encrypt takes plain text
docs/migration/RUNBOOK.md — Demo machine and switch-over runbook: backup, env vars, dry run, run, verify, re-run

## tests/integration
tests/integration/shell-profile-companies.test.ts — signature specimen, sidebar recent companies, list columns and the bell

## scripts/migration (review fixes)
scripts/migration/fixture/seed/seed-review-cases.ts — Made-up fixture rows for the review fixes: an orphan note tab, NRIC-bearing audit changes, one soft-deleted contact
scripts/migration/fixture/backup/archive-entry.ts — entry type for the writer
scripts/migration/fixture/backup/archive-writer.ts — writes an Oakcloud-format archive (test and fixture only)
scripts/migration/fixture/backup/build-backup-manifest.ts — builds the manifest object
scripts/migration/fixture/backup/content-type-for.ts — content type from the extension
scripts/migration/fixture/backup/dump-fixture-table.ts — writes a table as row_to_json lines, unlocking secrets
scripts/migration/fixture/backup/entry-chunks.ts — yields entry headers and bytes
scripts/migration/fixture/backup/entry-header-bytes.ts — entry header bytes (name length, name, size)
scripts/migration/fixture/backup/fixture-secret-columns.ts — secret columns per table
scripts/migration/fixture/backup/list-fixture-files.ts — lists uploads as stored files with SHA-256
scripts/migration/fixture/backup/list-fixture-tables.ts — imports the moved excluded-tables
scripts/migration/fixture/backup/make-fixture-backup.ts — orchestrates the dump, manifest and archive
scripts/migration/fixture/backup/read-fixture-migrations.ts — falls back to the recorded Oakcloud migrations
scripts/migration/fixture/backup/read-fixture-workspaces.ts — workspaces from tenants, ordered by id
scripts/migration/fixture/backup/resolve-backup-password.ts — password from env, or the made-up default kept in .tmp
scripts/migration/fixture/backup/unlock-fixture-secret.ts — unlocks one secret with the fixture key
scripts/migration/fixture/backup/walk-files.ts — lists files under a folder
scripts/migration/migrate/engine/describe-write-error.ts — The Prisma error code and field names MIGRATION_DEBUG may print for a failed write, never the message
scripts/migration/migrate/engine/lacks-parent-in-tenant.ts — S5: true for an all-scope row whose parent keys all failed to resolve in this workspace
scripts/migration/migrate/engine/move-to-bin.ts — S3: sets deletedAt to the run time for a row soft-deleted in Oakcloud and returns its original deletion time
scripts/migration/migrate/engine/note-binned.ts — Adds a row's original Oakcloud deletion time to the table's recycle-bin counts in the report
scripts/migration/migrate/source/assert-single-select.ts — Refuses any source SQL that is not one SELECT (no semicolons)
scripts/migration/migrate/source/build-table-select.ts — builds the parameterized SELECT for a TableRead
scripts/migration/migrate/source/disk-files-port.ts — SourceFilesPort over the made-up fixture uploads folder (legacy fixture-database run only)
scripts/migration/migrate/source/list-source-tenants.ts — lists every workspace in the source
scripts/migration/migrate/source/pg-source-port.ts — SourcePort over the made-up fixture database connection (legacy run only)
scripts/migration/migrate/source/quote-ident.ts — quotes a Postgres identifier
scripts/migration/migrate/source/select-source.ts — pg fixture source only
scripts/migration/migrate/source/source-port.ts — SourcePort, TableRead and SourceFilesPort interfaces
scripts/migration/migrate/source/backup/backup-files-port.ts — SourceFilesPort over the backup's files
scripts/migration/migrate/source/backup/backup-source-port.ts — SourcePort over an opened backup
scripts/migration/migrate/source/backup/coerce-backup-value.ts — converts a row_to_json value to pg's value for its kind
scripts/migration/migrate/source/backup/coerce-row.ts — coerces the listed columns of a raw row
scripts/migration/migrate/source/backup/column-kinds-for.ts — kinds of one table, failing for unknown tables
scripts/migration/migrate/source/backup/compare-for-order.ts — ascending comparison with nulls last
scripts/migration/migrate/source/backup/encode-pg-array-literal.ts — Postgres text form of enum arrays
scripts/migration/migrate/source/backup/known-oakcloud-migrations.ts — generated list of Oakcloud migrations the map was built for
scripts/migration/migrate/source/backup/matches-read.ts — applies TableRead filters to raw rows
scripts/migration/migrate/source/backup/needed-columns.ts — every column a read touches
scripts/migration/migrate/source/backup/order-rows.ts — sorts rows by keys
scripts/migration/migrate/source/backup/project-row.ts — keeps the requested columns
scripts/migration/migrate/source/backup/read-backup-table.ts — tables left out of backups read as empty
scripts/migration/migrate/source/backup/source-column-types.ts — regenerated column map from Oakcloud's schema
scripts/migration/migrate/source/backup/source-value-kind.ts — value kinds per column
scripts/migration/migrate/source/backup/excluded-tables.ts — tables Oakcloud leaves out of a backup (moved from fixture/backup)
scripts/migration/migrate/transform/has-nric-shape.ts — True when a text holds an NRIC/FIN-shaped string
scripts/migration/migrate/transform/nric-pattern.ts — The NRIC/FIN shape pattern
scripts/migration/migrate/import-backup.ts — CLI for the backup import (password via prompt or stdin)
scripts/migration/migrate/import/check-oakcloud-schema.ts — compares the manifest's migrations with the known list
scripts/migration/migrate/import/describe-verification.ts — verify entry and finding lines for the report
scripts/migration/migrate/import/did-import-fail.ts — blocker or failed verify gives exit code 1
scripts/migration/migrate/import/import-workspace.ts — imports one workspace and turns failures into blockers
scripts/migration/migrate/import/migrated-workspace.ts — type for a copied workspace awaiting verify
scripts/migration/migrate/import/print-import-summary.ts — prints the report to the terminal
scripts/migration/migrate/import/safe-reason.ts — report-safe failure reason
scripts/migration/migrate/import/start-report.ts — starting report: schema blockers and warnings
scripts/migration/migrate/import/summarize-module-warnings.ts — warnings grouped by table and reason with counts
scripts/migration/migrate/import/to-module-reports.ts — module results to report entries
scripts/migration/migrate/import/verify-workspace.ts — verifies one workspace using this run's counts
scripts/migration/migrate/import/write-import-report.ts — writes the report JSON under scripts/migration/reports
scripts/migration/migrate/run-oakcloud-import.ts — runOakcloudImport: open the backup, check the schema, import every workspace, verify each, always clean up
scripts/migration/migrate/run-workspace-migration.ts — migrates one workspace through all modules with a fresh context
scripts/migration/verify/compare/json-has-nric-shape.ts — True when any string inside a JSON value looks like an NRIC/FIN number
tests/migration/assert-single-select.test.ts — Tests for the one-SELECT rule on the source connection
tests/migration/bin-and-parent-rules.test.ts — Tests for the recycle-bin time, all-scope parent rule and debug error text
tests/migration/scrub-sensitive-json.test.ts — Tests for NRIC shape detection.
tests/migration/oakcloud-backup/backup-source-parity.test.ts — backup vs pg on the live fixture (filters, ordered ids, connector secrets, and about 8 tables by kind)
tests/migration/oakcloud-backup/coerce-backup-value.test.ts — coercion for every kind
tests/migration/oakcloud-backup/decode-secret.test.ts — secret decode
tests/migration/oakcloud-backup/fixture-available.ts — test helpers
tests/migration/oakcloud-backup/kind-coverage.ts — test helpers
tests/migration/oakcloud-backup/manifest-schema.test.ts — schema and format checks
tests/migration/oakcloud-backup/round-trip.test.ts — removed an unused variable
tests/migration/oakcloud-backup/scan-numbers.test.ts — number scanner
tests/migration/oakcloud-backup/scratch-dir.ts — test helpers
tests/migration/oakcloud-backup/synthetic-backup.ts — test helpers
tests/migration/oakcloud-backup/synthetic-constants.ts — test helpers
tests/migration/oakcloud-backup/synthetic-manifest-input.ts — test helpers
tests/migration/oakcloud-backup/tamper-and-password.test.ts — wrong password, flipped bytes, bad magic, newer version, truncation, size limit; staging removed
tests/migration/oakcloud-backup/traversal.test.ts — hostile entry names and duplicates refused; staging removed
tests/migration/column-map.test.ts — generator rules, and the checked-in map equals Oakcloud's schema output
tests/migration/oakcloud-import-blocked.test.ts — unknown migration blocker, wrong password, staging cleanup
tests/migration/oakcloud-import-schema.test.ts — migration check and starting report
scripts/migration/verify/compare/tag-of.ts — A short per-run keyed tag of a value, so a report can show that two values differ without printing them
scripts/migration/verify/run-workspace-verification.ts — verifies one workspace and returns the report
scripts/migration/column-map/build-column-map.ts — table to column to kind map from schema text
scripts/migration/column-map/generate-column-map.ts — CLI that regenerates the column map and migration list from Oakcloud's prisma folder
scripts/migration/column-map/list-migration-names.ts — migration folder names
scripts/migration/column-map/mapped-name.ts — reads @map and @@map names
scripts/migration/column-map/parse-field-line.ts — parses one model field line
scripts/migration/column-map/prisma-field-kind.ts — Prisma type to value kind, failing on unknown types
scripts/migration/column-map/read-blocks.ts — splits a Prisma schema into model and enum blocks
scripts/migration/column-map/render-column-map.ts — renders source-column-types.ts
scripts/migration/column-map/render-known-migrations.ts — renders known-oakcloud-migrations.ts

## scripts/dev
scripts/dev/mcp-live-check.ts — One-off check of the running app's /mcp endpoint over real HTTP
scripts/dev/mcp-live-post.ts — One JSON-RPC POST to the MCP endpoint in JSON mode
scripts/dev/clean-test-workspaces.ts — Deletes leftover test workspaces (slug "test-...") from the test database, all created before now; prints counts only
scripts/billing/resolve-duplicate-occurrences.ts — Cancels the extra rows of repeated billing charges (dry run by default, --apply to change, --out required for the ids-only report)
scripts/billing/lib/parse-repair-args.ts — Reads the repair script arguments (--out, --dry-run, --apply, --workspace)
scripts/billing/lib/as-scoped-tx.ts — Views the raw client as the scoped client type the shared billing functions take
scripts/billing/lib/apply-transaction-options.ts — the explicit timeout and wait for the repair's apply transaction
scripts/billing/lib/repair-duplicate-occurrences.ts — Finds repeated billing charges and, when applying, cancels the clean extras per workspace inside a guarded transaction
scripts/billing/lib/repair-report-types.ts — Shape of the repair report (ids and reason codes only)
scripts/billing/lib/write-repair-audit.ts — Writes the repair audit row for one workspace in the repair transaction (kept and cancelled ids per group)
tests/scripts/parse-repair-args.test.ts — Tests for the repair script arguments

## scripts/backup
scripts/backup/decrypt-backup.ts — offline tool to open a locked backup with its password
scripts/backup/parse-decrypt-args.ts — argument parsing (refuses options)
scripts/backup/read-password-from-stdin.ts — first line of piped stdin
scripts/backup/read-password-from-tty.ts — no-echo prompt
scripts/backup/read-password.ts — TTY or stdin password reader
scripts/e2e/flows/f01-add-company.mjs — E2E: add company, opening the More menu first.
scripts/e2e/flows/f02-assign-service.mjs — flow 2: assign a service
scripts/e2e/flows/f03-deadline-listed.mjs — flow 3: the deadline appears on Deadlines
scripts/e2e/flows/f04-task-pipeline.mjs — E2E: create a task for the company from the Client Onboarding pipeline, find it by its title
scripts/e2e/flows/f05-document-request.mjs — flow 5: document request and Preview as client
scripts/e2e/flows/f06-generate-document.mjs — finalised and vault copy checks use the status and "…" menu
scripts/e2e/flows/f07-esign.mjs — Sends the finalised document for e-signing, signs from the outbox link, checks the signed copy on the Documents card and in the vault
scripts/e2e/flows/f08-vault-invoice.mjs — uploads an invoice without AI, types the financial details and approves them
scripts/e2e/flows/f09-log-communication.mjs — E2E: log a call from the Matched emails More menu.
scripts/e2e/flows/f10-home-cards.mjs — flow 10: Home shows its cards
scripts/e2e/lib/random-nric.mjs — a random S-prefix NRIC with a correct check letter, so each e2e run creates a fresh contact
scripts/e2e/lib/read-oakcloud-password.mjs — reads the backup password for flow 12 from the env or the file beside the backup (never printed)
scripts/e2e/lib/upload-without-ai.mjs — ticks "Upload without AI extraction" when it is offered (it is hidden with no AI connector)
scripts/e2e/lib/wait-for-import-status.mjs — waits for a status pill label on the import page
scripts/e2e/flows/f12-oakcloud-import.mjs — flow 12: upload, preview and import the fixture Oakcloud backup, then check both workspaces verified (runs only with E2E_OAKCLOUD_BACKUP)
scripts/e2e/flows/f11-vault-merge.mjs — uploads two PDFs merged into one, and checks the merged document is read
scripts/e2e/lib/add-linked-contact.mjs — E2E: makes a contact and links it as Director with the Link contact button on the Contact details tab
scripts/e2e/lib/build-envelope.mjs — walks the New envelope wizard to the review step with one signer
scripts/e2e/lib/check-mail-mode.mjs — refuses to run unless MAIL_MODE is outbox
scripts/e2e/lib/check.mjs — throws a readable error when an expectation is not met
scripts/e2e/lib/check-nothing-wider.mjs — E2E step: at 1000, 1100, 1200 and 1440 px no box on the page scrolls sideways and nothing runs over its card
scripts/e2e/lib/click-until.mjs — repeats a click until the expected element shows
scripts/e2e/lib/config.mjs — base URLs, Chrome path, output folder and the per-run stamp and name
scripts/e2e/lib/dialog.mjs — returns the open dialog locator
scripts/e2e/lib/go.mjs — opens a staff path and waits for the page to settle
scripts/e2e/lib/make-signing-template.mjs — makes a template in Setup, with a signature block for each director when asked
scripts/e2e/lib/make-invoice-pdf.mjs — builds a made-up one-page invoice PDF
scripts/e2e/lib/open-dialog.mjs — presses a button until its dialog opens
scripts/e2e/lib/pdf-text.mjs — the words of a PDF the signed-in person may open
scripts/e2e/lib/read-outbox-link.mjs — finds the signing link in the newest outbox mail for an address
scripts/e2e/lib/results.mjs — the list of flow outcomes
scripts/e2e/lib/run-flow.mjs — runs one flow and records pass or fail with a screenshot
scripts/e2e/lib/shot.mjs — saves a full-page screenshot to tests/output/e2e
scripts/e2e/lib/sign-as-client.mjs — signs a link in a fresh browser session with a typed name
scripts/e2e/lib/sign-in.mjs — staff sign-in from CHECK_EMAIL and CHECK_PASSWORD
scripts/e2e/lib/sign-form-question.mjs — signs a public form's signature question by typing a name in its dialog
scripts/e2e/flows/f20-setup-to-signed.mjs — E2E: a batch from the first choice to the check page: "Today", own wording, its envelope in e-signing, sent, signed, certificate and signature ID
tests/scripts/build-types.test.ts — Tests that a build type-checks the whole app and none of its tests
tests/scripts/clear-old-build-types.test.ts — Tests that a build starts without the type files of older builds and touches nothing else
tests/scripts/e2e-sign-form-question.test.ts — Tests that the browser flows' signing step matches the words on screen
tests/integration/forms-id-reason.test.ts — Test: a refused ID number says why and is never shown back
scripts/e2e/lib/signing-origin.mjs — picks the public surface if it answers, else the staff process
scripts/e2e/lib/state.mjs — ids and names that earlier flows pass to later ones
scripts/e2e/run.mjs — signs in and runs the staff flows in order (flow 12 only with E2E_OAKCLOUD_BACKUP), or only those E2E_ONLY names (E2E_ONLY=01,06,07,20), then reports pass/fail

## tests/integration
tests/integration/acra-paging.test.ts — ACRA records paging, sorting and search, and a company's ACRA record by UEN, on the database
tests/integration/automation-runs-paging.test.ts — Run history pages with no run repeated or missing, and counts with the list's filter
tests/integration/communication-paging.test.ts — Communication pages sort the whole list before cutting and keep ties in order
tests/integration/connector-usage-pages.test.ts — The connector usage log pages newest first and counts all rows
tests/integration/contact-audit-paging.test.ts — A contact's history pages and sorts as a whole
tests/integration/forms-add-from-list.test.ts — Adding a Dropdown linked to a saved list, and refusing a missing or foreign list
tests/integration/forms-name-check.test.ts — The company name check's real query on made-up register rows, and the check made on submit
tests/integration/forms-rules-people-page.test.ts — A people page through the real routes: stops, ID number reasons, hidden-answer stop
tests/integration/generated-documents-paging.test.ts — Generated documents sort the whole list before cutting a page
tests/integration/intake-paging.test.ts — Intake inbox pages per source, counts every source and opens a linked item's page
tests/integration/recycle-bin-counts.test.ts — Recycle bin counts come from the database when the list is cut
tests/integration/services-page-default.test.ts — Regression: the default Services view pages services, not companies
tests/integration/backup-lock-offline.test.ts — runs the offline tool as a separate process
tests/integration/backup-lock.test.ts — set, change, remove, download, restore and scheduled-seal flows
tests/integration/generated-document-edit.test.ts — tests for editing: sanitise, PDF, revision, audit, stale, empty, finalised and agent refusals
tests/integration/mcp-assign-task-proposal.test.ts — approved, rejected and stale cases for owner
tests/integration/mcp-company-officer-proposal.test.ts — approved, rejected and stale cases for officers; checks no ID number is written
tests/integration/mcp-mark-deadline-filed-proposal.test.ts — approved, rejected and stale cases for deadline filing; a client-filed deadline says so in its proof note
tests/integration/mcp-merge-contacts-proposal.test.ts — approved, rejected and stale cases for contact merge
tests/integration/mcp-task-status-proposal.test.ts — approved, rejected and stale cases for task status
tests/integration/esigning-anchored-fields.test.ts — With the real Chrome: boxes go to the matching signer, move with the text in a draft envelope and never in a sent one, and hand-placed ones are pointed out
tests/integration/signature-boxes.invariants.test.ts — From template to box through the server, in any order of changes: each signature block has one box or a warning; old pages, new officers, ID numbers with dots
tests/integration/generation-repeats.test.ts — Sections for each person through generation: everyone or the picked ones, ID numbers read only for who is printed, answers about each person, contact lists
tests/integration/live-documents-join.test.ts — Live documents under the rules of the others: typed ID numbers, people who left, the document's year, refused writes, automation values
tests/integration/live-documents.test.ts — Making, saving, finalising and picking in live documents; clashes; ID numbers; letters refreshed
tests/integration/live-editor-browser.test.ts — The live document screen in a real Chrome: answers, picks, rules, switches, popover, blanks and their colours, the page on a phone, paste, undo, a refused save, 60 pages

## tests/integration/helpers
tests/integration/helpers/backup-lock-mutex.ts — cross-file mutex so the install-wide backup password set in one test file never seals another file's backups
tests/integration/helpers/version-of.ts — Test helper that reads the current version of a financial reading
tests/integration/helpers/delete-test-workspaces.ts — Deletes many test workspaces and their rows in batches
scripts/check.mjs — npm run check: runs typecheck, lint, tests and the three file-rule checks side by side, each with its own log in tests/output/check
scripts/vitest/list-test-files.mjs — Lists every *.test.ts file below a folder
scripts/vitest/shared-worker-tests.mjs — Picks the unit tests under src that cannot leak state, so Vitest runs them in shared workers (vitest.config.mts)
tests/integration/pipelines-health-batched.test.ts — Pipeline health for many pipelines matches asking one at a time, refuses foreign ids, and keeps its query count flat
tests/integration/helpers/count-queries.ts — Counts the statements a function sends to Postgres, for tests that keep a query count from growing with the data
tests/integration/helpers/purge-old-test-users.ts — Deletes the leftover makeUser users (user-<hex>@example.test) older than a cutoff that belong to no workspace, in batches
tests/integration/helpers/purge-old-test-workspaces.ts — Finds test workspaces (slug "test-..." and the form tests' random slugs) older than a cutoff and deletes them in batches
tests/integration/oakcloud-import-run.test.ts — preview, blocker, IMPORT word, lock, password and remove tests (engine mocked).
tests/integration/oakcloud-import-delete.test.ts — deleting an import entry: a crashed (stale) run is deletable, a held lock refuses
tests/integration/oakcloud-import-upload.test.ts — upload, refusal, access, route and pick tests (engine not needed).
tests/integration/oakcloud-import.test.ts — fixture backup into the test database: dry run, real run, repeat run, verify, report hygiene

scripts/mockup-compare/views.json — fixed capture states for clientlink, verify and billing-billed
scripts/mockup-compare/run.mjs — entry point; captures screenshots, styles, tokens and index
scripts/mockup-compare/lib/constants.mjs — paths, widths, BASE_URL, PUBLIC_URL (falls back to the staff origin) and mockup file defaults
scripts/mockup-compare/lib/load-mock-page.mjs — Loads the mockup in standards mode with a base tag and opens one view by its hash
scripts/mockup-compare/lib/new-app-context.mjs — A fresh browser context for one app view: signed-in state, theme preference and colour scheme
scripts/mockup-compare/lib/sign-in-state.mjs — Signs in once and returns the cookies and local storage that every app view starts from
scripts/mockup-compare/lib/load-views.mjs — reads views.json, optional VIEWS filter
scripts/mockup-compare/lib/resolve-app-url.mjs — also fills `[company]` and `[previewcompany]` in a view route
scripts/mockup-compare/lib/prepare-app.mjs — signs in and resolves ids via scripts/lib/screens, plus the first task id from the drawer links and a company with open client-link items
scripts/mockup-compare/lib/resolve-preview-company.mjs — finds, at run time, a company whose client-link preview has open item cards
scripts/mockup-compare/lib/run-clicks.mjs — clicks step selectors, reports the first one not found
scripts/mockup-compare/lib/visit-side.mjs — opens one side, reads styles, takes a full-page screenshot
scripts/mockup-compare/lib/capture-mock.mjs — captures a mockup view at one width in a fresh context
scripts/mockup-compare/lib/capture-app.mjs — captures an Oakportal route at one width
scripts/mockup-compare/lib/record-result.mjs — stores per-width status and styles for a view
scripts/mockup-compare/lib/read-role-styles.mjs — computed styles per role in the page
scripts/mockup-compare/lib/style-roles.mjs — style properties and per-side role selectors
scripts/mockup-compare/lib/diff-styles.mjs — style differences between the two sides
scripts/mockup-compare/lib/format-style-table.mjs — markdown table of style differences
scripts/mockup-compare/lib/read-mock-css.mjs — CSS from the mockup's style blocks
scripts/mockup-compare/lib/read-app-css.mjs — src/styles/tokens.css text
scripts/mockup-compare/lib/parse-token-blocks.mjs — custom properties from :root and the dark override
scripts/mockup-compare/lib/split-top-level.mjs — splits on commas outside parentheses
scripts/mockup-compare/lib/resolve-scheme.mjs — resolves light-dark() for a colour scheme
scripts/mockup-compare/lib/compare-tokens.mjs — same, different or missing rows per token
scripts/mockup-compare/lib/write-tokens.mjs — compares tokens and writes tokens.md
scripts/mockup-compare/lib/format-tokens-md.mjs — tokens.md text
scripts/mockup-compare/lib/build-outputs.mjs — writes styles.json, tokens.md and index.md, returns the summary
scripts/mockup-compare/lib/format-index-md.mjs — index.md text
tests/mockup-compare/compare.test.ts — vitest for the pure helpers above
tests/integration/pipeline-stage-limits.test.ts — Integration: stage time limits, copied into drafts, over-limit health
tests/integration/rule-impact.test.ts — Integration: the open deadlines a rule change affects
tests/integration/audit-history-kinds.test.ts — tests that every history kind filter stays inside the company or resource asked for
tests/integration/helpers/accept-all-fields.ts — test helper: accepts every undecided field one by one, as a person would
tests/integration/vault-extracted-save.test.ts — Two-user stale save, BizFile refusal and partial update tests
tests/integration/communication-from-email.test.ts — Integration tests for the optional sender address on a logged communication.
tests/integration/forms-views.test.ts — Integration tests for counting form link views (cookie, rate limit, hashed address).
tests/integration/forms-new-responses.test.ts — Integration tests for the count of form responses waiting for review (total and per form, scoped, permission)
tests/integration/p5c-company-lookups.test.ts — Integration tests for findGenerationCompany and listCompanyEnvelopeChoices (scope, removed rows, permission)
tests/integration/helpers/make-stage-task.ts — publishes a one-stage pipeline and starts a task on it
tests/integration/helpers/make-stage-workspace.ts — a workspace with a member, a company and a primary contact for the stage tests
tests/integration/helpers/stage-test-grants.ts — the read, create and update grants the stage tests use
tests/integration/helpers/stage-workspace-type.ts — the type of makeStageWorkspace's result
tests/integration/stage-types-approval-service.test.ts — integration tests for the Approval and Create service stage types
tests/integration/stage-types-requests.test.ts — integration tests for the Form request and Document request stage types
tests/integration/stage-types-wait-agent.test.ts — integration tests for the Wait until a date and Agent step stage types, publishing checks and immutability
scripts/setup/create-first-admin.ts — CLI: creates the first workspace, system roles and Admin on an empty install
scripts/setup/lib/setup-first-admin.ts — Orchestrates workspace, roles, Admin user, membership and audit in one transaction
scripts/setup/lib/parse-setup-args.ts — Command-line parsing and zod validation of setup arguments
scripts/setup/lib/setup-usage.ts — Usage text printed by `--help` and on argument errors
scripts/setup/lib/first-admin-types.ts — Shared types for the setup request, password and result
scripts/setup/lib/generate-password.ts — Random password that passes the app's rules (for `--generate-password`)
scripts/setup/lib/read-admin-password.ts — Prompts for the Admin password (twice on a terminal) or reads it from stdin
scripts/setup/lib/assert-admin-password.ts — Checks a password against the app's rules before anything is written
scripts/setup/lib/prepare-password.ts — Gets, checks and bcrypt-hashes the Admin password
scripts/setup/lib/count-identity-rows.ts — Counts users and workspaces for the empty-install check
scripts/setup/lib/assert-setup-allowed.ts — Refuses unless the database is empty or `--allow-existing` is set
scripts/setup/lib/find-workspace-by-slug.ts — Looks up a workspace by slug
scripts/setup/lib/find-user-by-email.ts — Looks up a user by normalised email
scripts/setup/lib/has-membership.ts — Checks whether a user is a member of a workspace
scripts/setup/lib/create-workspace.ts — Creates a workspace row
scripts/setup/lib/ensure-admin-role.ts — Returns the Admin role, creating the system roles only for a new workspace
scripts/setup/lib/create-admin-user.ts — Creates the ACTIVE user with must-change flag and first password history row
scripts/setup/lib/create-admin-membership.ts — Creates the ACTIVE Admin membership
scripts/setup/lib/write-setup-audit.ts — Writes an AuditLog row for setup actions without loading the app DB client
scripts/setup/lib/print-setup-summary.ts — Prints the setup result, with the generated password only when one was made
tests/integration/create-first-admin.test.ts — Integration tests: refusal, Admin sign-in, idempotence, password rules
tests/integration/forms-views-fixes.test.ts — Tests padded public ids, prefetch and cross-site views, and the atomic view limit
tests/integration/stage-fixes.test.ts — Tests the Create service race, claims, approval races, publish checks and the manager override
tests/integration/stage-hooks-fixes.test.ts — Tests the draft link and mark-received hooks and the single send of a form
tests/integration/vault-folder-counts.test.ts — Tests vault folder counts past 500 documents and the folder listing
scripts/e2e/lib/check-copy-link.mjs — E2E step: on the LAN address (insecure context) clicks Copy link and checks the toast
scripts/e2e/lib/pick-company.mjs — E2E helper: chooses a company in the type-ahead company picker by typing and clicking the match
scripts/migration/column-map/is-empty-change.ts — True when a migration changes no table or column
scripts/migration/column-map/parse-default-literal.ts — Reads a plain DEFAULT literal
scripts/migration/column-map/parse-migration-sql.ts — Reads creates, adds, renames and drops from one migration.sql
scripts/migration/column-map/read-migration-changes.ts — Reads every migration folder's changes
scripts/migration/column-map/render-migration-changes.ts — Renders migration-changes.ts
scripts/migration/column-map/split-top-level.ts — Splits ALTER clauses at top-level commas
scripts/migration/column-map/strip-sql-comments.ts — Removes SQL comments
scripts/migration/fixture/backup/older-backup-shape.ts — Tables and columns an older Oakcloud backup lacks
scripts/migration/migrate/import/describe-missing-changes.ts — Warnings for renames and drops in missing migrations
scripts/migration/migrate/source/backup/column-source.ts — Type: which backup column feeds a read column, and its fallback
scripts/migration/migrate/source/backup/create-gap-plan.ts — Builds the plan for the migrations a backup lacks
scripts/migration/migrate/source/backup/describe-absent-column.ts — Warning text for a column read as its default
scripts/migration/migrate/source/backup/gap-plan-types.ts — Types for tracing a table or column through missing migrations
scripts/migration/migrate/source/backup/migration-change.ts — Type of what one Oakcloud migration creates, adds, renames and drops
scripts/migration/migrate/source/backup/migration-changes.ts — GENERATED per-migration table and column changes
scripts/migration/migrate/source/backup/plan-backup-columns.ts — Picks each read column's source, allows only gaps a missing migration explains
scripts/migration/migrate/source/backup/trace-source-name.ts — Follows a table or column back to its name in an older backup and the missing migration that adds it
scripts/migration/migrate/source/backup/view-backup-row.ts — Shows a raw backup row under today's column names
tests/migration/migration-changes.test.ts — Parser, checked-in map and replay tests
tests/migration/oakcloud-backup/fake-backup-handle.ts — In-memory backup handle for tests
tests/migration/oakcloud-backup/older-backup-source.test.ts — Table, column, filter and blocker cases for an older backup
tests/migration/older-oakcloud-import.test.ts — Fixture dry-run import of an older backup and a mismatched one
scripts/setup/lib/count-starter-rows.ts — Row counts of what the starter set can add, to tell whether a run added anything
scripts/setup/lib/print-starter-set.ts — Prints the starter set lines after the setup summary
scripts/setup/lib/apply-starter-set.ts — Adds the Singapore starter set (calendar, deadline rules, catalogue, chart of accounts, pipelines) to a workspace, repeatably
tests/integration/apply-starter-set.test.ts — The starter set adds the Singapore data once; a re-run after edits and deletes changes and restores nothing
scripts/migration/column-map/parse-update-columns.ts — Columns an UPDATE statement sets.
scripts/migration/fixture/seed/add-fixture-document.ts — Seeds one made-up vault document.
scripts/migration/fixture/seed/seed-real-import-causes.ts — Seed rows that reproduce the real-import causes.
scripts/migration/migrate/engine/apply-late-links.ts — Sets parent links once the parent has been copied.
scripts/migration/migrate/engine/optional-when-missing.ts — Says whether a missing parent leaves a nullable link empty: own earlier version, or a person on a creator-style or status link.
scripts/migration/migrate/import/describe-skip-reasons.ts — One line per table that skipped rows, with reasons and counts, for the CLI.
scripts/migration/migrate/import/find-schema-inconsistencies.ts — S2/S3 checks that a backup's migration list holds together.
scripts/migration/migrate/import/refuse-unauthorised-workspaces.ts — Before a real run, blocks the import if the importer is not an Admin of an existing target workspace
scripts/migration/migrate/rules/shape-agreement-fee-line-rows.ts — Agreement fee line billing timing from the client fee line.
scripts/migration/migrate/rules/shape-document-rows.ts — Document category and sub-category from the current revision.
scripts/migration/migrate/rules/shape-form-upload-rows.ts — FormUpload field key from the form field.
scripts/migration/migrate/source/backup/is-now-default.ts — Tests for that marker.
scripts/migration/migrate/source/backup/now-default.ts — Marker for CURRENT_TIMESTAMP defaults.
scripts/migration/migrate/source/backup/resolve-fallback.ts — A missing column's fallback in the form its kind expects.
scripts/migration/repair/purge-workspace.ts — CLI that removes one imported workspace completely (`--dry-run`, `--yes`), so its import can be redone.
scripts/migration/repair/purge-workspace-args.ts — Purge arguments: `--workspace`, `--dry-run`, `--yes`, `--audit-workspace`, tests-only `--force-not-imported`.
scripts/migration/repair/lib/purge-types.ts — Types for the purge plan, counts and report.
scripts/migration/repair/lib/purge-quote.ts — Quotes a table or column name for the purge SQL after checking it.
scripts/migration/repair/lib/purge-read-foreign-keys.ts — Reads every foreign key (columns, rule, nullability) from the database catalog.
scripts/migration/repair/lib/purge-find-member-tables.ts — Finds the tables that belong to one workspace, with and without a workspaceId.
scripts/migration/repair/lib/purge-build-where.ts — Builds the condition that picks a table's rows for one workspace.
scripts/migration/repair/lib/purge-clearable-column.ts — Picks the nullable column of a foreign key that can be cleared to break a circle.
scripts/migration/repair/lib/purge-order-tables.ts — Orders tables children first and finds the circular links to clear.
scripts/migration/repair/lib/purge-plan-steps.ts — Builds the ordered clear and delete steps for a workspace from the schema.
scripts/migration/repair/lib/purge-find-users.ts — Decides which people go with the workspace and which stay.
scripts/migration/repair/lib/purge-user-steps.ts — The delete steps for the people removed with the workspace.
scripts/migration/repair/lib/purge-step-sql.ts — SQL text of one purge step, as a count or as a change.
scripts/migration/repair/lib/purge-add-count.ts — Adds one step's row count to the running counts.
scripts/migration/repair/lib/purge-count-steps.ts — Dry run: counts what every step would touch.
scripts/migration/repair/lib/purge-run-steps.ts — Real run: executes every step inside one transaction.
scripts/migration/repair/lib/purge-read-file-keys.ts — Reads the local storage keys of a workspace's files.
scripts/migration/repair/lib/purge-find-file-keys.ts — Lists the workspace's files on disk (stored keys plus its folder).
scripts/migration/repair/lib/purge-list-folder-files.ts — Lists the files under one storage folder, recursively.
scripts/migration/repair/lib/purge-remove-files.ts — Removes the files and the workspace folder after the commit.
scripts/migration/repair/lib/purge-read-report-files.ts — Reads workspace ids from real command-line import report files.
scripts/migration/repair/lib/purge-find-import-marker.ts — Proves a workspace came from an Oakcloud import (record or report file).
scripts/migration/repair/lib/purge-pick-audit-workspace.ts — Chooses the other workspace that holds the audit entry.
scripts/migration/repair/lib/purge-write-audit.ts — Writes the purge audit entry (ids and counts only).
scripts/migration/repair/lib/purge-workspace-run.ts — Purges one imported workspace: lock, checks, one transaction, files, audit.
scripts/migration/repair/lib/purge-format-report.ts — Formats the purge report as lines of counts.
scripts/migration/repair/restore-dropped-rows.ts — Command that adds the list-linked questions and contact notes the first Oakcloud import skipped, from the same backup (preview unless --yes)
scripts/migration/repair/restore-dropped-args.ts — Reads and checks the arguments of the restore command
scripts/migration/repair/lib/restore-dropped-run.ts — Takes the import lock, finds the missing rows and adds them in one transaction
scripts/migration/repair/lib/restore-dropped-error-text.ts — what the repair prints when it stops: never a database error's own words
scripts/migration/repair/lib/restore-dropped-find.ts — Sorts a backup table's rows into add, already there, key in use, or cannot add
scripts/migration/repair/lib/restore-dropped-plans.ts — Which tables the repair covers and how to recognise their lost rows
scripts/migration/repair/lib/restore-dropped-write.ts — Creates the restored rows and the audit entry in one transaction
scripts/migration/repair/lib/restore-dropped-format.ts — Prints the repair report as plain lines
scripts/migration/repair/lib/restore-dropped-types.ts — Types for the repair input and report
scripts/migration/repair/lib/restore-dropped-place.ts — Decides where each lost question goes on its form and which ones the builder's checks would refuse
scripts/migration/repair/lib/restore-dropped-order-form.ts — Puts lost questions after their nearest surviving neighbour from the backup
scripts/migration/repair/lib/restore-dropped-refuse.ts — Finds lost questions whose rule or repeating section the builder would refuse
scripts/migration/repair/lib/restore-dropped-renamed-keys.ts — Finds restored questions whose options or validation name a key the form no longer has
scripts/migration/repair/lib/restore-dropped-as-question.ts — Reads a question row as the small shape the ordering uses
scripts/migration/verify/context/load-carried-users.ts — Source users the migrator carries, for verify.
tests/integration/oakcloud-import-grant-admin.test.ts — Tests that the importer is made Admin.
tests/migration/oakcloud-backup/older-backup-gaps.test.ts — Tests for B1, B2, S1, S2, S3.
tests/migration/real-import-fixes.test.ts — Tests for skip reasons and optional links.
tests/migration/purge-workspace-args.test.ts — Tests for the purge tool's arguments.
tests/migration/purge-plan.test.ts — Tests that the purge plan covers every workspace table in a safe order.
tests/migration/purge-workspace.test.ts — Tests purge on a small workspace: refusals, dry run equals real run, users, files, audit.
tests/migration/purge-and-reimport.test.ts — Tests fixture import, purge, and the same backup importing again.
scripts/migration/verify/table/count-row-json-id-numbers.ts — Counts the JSON columns of a migrated row that hold an NRIC/FIN-shaped string (informational)
scripts/migration/verify/table/id-number-json-finding.ts — One informational warning per table: how many JSON values hold an ID number; the app masks them on display
tests/migration/verify/id-number-json.test.ts — Tests for the JSON ID-number count, the informational verify warning and the unscrubbed audit import
tests/integration/id-number-display.test.ts — Tests masking on display (forms, drafts, audit, vault reading, page text, search), the audited reveal and that saves keep the stored original
scripts/migration/column-map/find-unparsed-updates.ts — Counts UPDATE statements the backfill detection did not read, for review.
scripts/migration/column-map/slice-from-top-level-update.ts — The text from the UPDATE keyword after a WITH clause.
scripts/migration/migrate/engine/creator-style-link.ts — True for a link to a person that only records who did something.
scripts/migration/migrate/engine/status-bearing-link.ts — True for a link to a person that carries a status (deleted by, waived by, owner).
tests/integration/switch-workspace-uuid.test.ts — Tests switching to a workspace with a UUID id, member and non-member (password session).
tests/integration/sign-in-mail-every-workspace.test.ts — the sign-in pages say email is on only when every active workspace sends through Microsoft 365
tests/integration/sign-in-last-workspace.test.ts — DB-backed tests: sign-in returns to the last used workspace (skips a suspended one) and sessions last 12 hours or 14 days
tests/integration/ask-score-retry.test.ts — DB-backed tests: Retry of a failed Ask Score question (row, ownership, one winner of two clicks, stale sending), the failure reason, the delivery audit and Not sent in Earlier questions
prisma/schema/docs-drafts.prisma — GenerationWizardDraft and TemplatePartialDraft models
prisma/schema/saved-conversations.prisma — SavedConversation model (owner-private, masked messages Json)
scripts/migration/repair/lib/force-not-imported-allowed.ts — Allows --force-not-imported only with NODE_ENV=test and a _test database
scripts/migration/repair/lib/is-oakcloud-tenant-id.ts — UUID-shape check for --confirm-workspace-id
tests/integration/csv-export.test.ts — Integration tests for permissions, scoping, masking, audit entries
tests/integration/generated-document-docx.test.ts — Integration test: valid DOCX, stored once, audit, permission, workspace scope, deleted document.
tests/integration/oakcloud-import-failed-run-grant.test.ts — A module fails after creation, importer still Admin; re-run path
tests/integration/save-drafts.test.ts — Integration tests for wizard and section drafts
tests/integration/saved-conversations.test.ts — Save, own-only, masking, rename, continue, delete tests
tests/integration/vault-split.test.ts — Integration tests for splitting, refusals and permissions
tests/integration/workspace-restore.test.ts — Restore integration tests.
tests/migration/purge-guards.test.ts — Tests the two purge guards
tests/migration/write-target-row-kept.test.ts — Tests kept versus updated outcomes
tests/migration/existing-workspace-import-guard.test.ts — Also covers the already-a-member case

## tests/lint
tests/lint/invariants-table.test.ts — docs/INVARIANTS.md counts its rows right and numbers each once
tests/lint/codemap-jobs.test.ts — Tests: codemap job lines
tests/lint/violation.ts — Violation (a line and a message) and LintRule (path and text in, violations out) types
tests/lint/list-source-files.ts — listSourceFiles(): repo-relative files under a folder that pass a filter, in stable order
tests/lint/pub-width-css.test.ts — Test: the public form's width rules sit only in the form's wide container query (a section's entry grid too) and use no colour
tests/lint/scan-rule.ts — scanRule(): runs one rule over the files and returns "path:line message" texts
tests/lint/is-app-source.ts — isAppSource(): a .ts or .tsx file that is not a test
tests/lint/is-app-tsx.ts — isAppTsx(): a .tsx file that is not a test
tests/lint/parse-tsx.ts — parseTsx(): the TypeScript syntax tree of a source text, with parent links
tests/lint/walk-nodes.ts — walkNodes(): visits a node and everything below it
tests/lint/jsx-tag.ts — jsxTag(): the opening tag of a JSX element or self-closing element
tests/lint/jsx-attribute.ts — jsxAttribute(): one named attribute on a JSX tag
tests/lint/attribute-text.ts — attributeText(): a JSX attribute's value as text
tests/lint/section-words.ts — sectionWords(): finds "partial", "clause", "resolution preset" and "Required" in what a person sees
tests/lint/is-shown-place.ts — isShownPlace(): whether a piece of source text is something a person sees
tests/lint/section-words.test.ts — Test: what a person sees says "section"; the short allowed list with reasons
tests/lint/field-messages-in-field.ts — Rule 1: every FieldMessages sits inside the Field (or fieldset) of its input and carries a matching name
tests/lint/field-messages-in-field.test.ts — Tests rule 1 on examples and on every staff form
tests/lint/form-no-validate.ts — Rule 2: a form with a required input spreads formProps or sets noValidate
tests/lint/form-no-validate.test.ts — Tests rule 2 on examples and on staff and sign-in forms
tests/lint/kept-form-values.ts — Rule 3: a staff form with two or more inputs does not hand React its action (use useKeptForm)
tests/lint/kept-form-values.test.ts — Tests rule 3 on examples and on every staff form
tests/lint/field-errors-only.ts — Rule 4: FieldMessages messages come from fieldErrors, never the whole-form error
tests/lint/field-errors-only.test.ts — Tests rule 4 on examples and on every component
tests/lint/no-aria-label-on-plain.ts — Rule 5: no aria-label on a span or div that has no role
tests/lint/no-aria-label-on-plain.test.ts — Tests rule 5 on examples and on every component
tests/lint/cookie-secure-from-env.ts — Rule 6: a cookie's Secure flag is never tied to NODE_ENV (use isCookieSecure)
tests/lint/cookie-secure-from-env.test.ts — Tests rule 6 on examples and on all source
tests/lint/no-test-file-imports.ts — Rule 7: a test file never imports another test file
tests/lint/no-test-file-imports.test.ts — Tests rule 7 on examples and on every test file
tests/lint/no-machine-paths.ts — Rule 8: no home-directory paths in src or tests
tests/lint/no-machine-paths.test.ts — Tests rule 8 on examples and on src and tests
tests/lint/count-noun-helper.ts — Rule 9: counted nouns (3 documents) are built with countNoun
tests/lint/count-noun-helper.test.ts — Tests rule 9 on examples and on all source
tests/lint/directive-first.ts — Rule 10: a "use server" or "use client" directive is the first statement of the file
tests/lint/directive-first.test.ts — Tests rule 10 on examples and on all source
tests/lint/function-child-in-client.ts — Rule: a file that gives a component a function as its child starts with "use client"
tests/lint/function-child-in-client.test.ts — Tests that rule on examples and on all source (the envelope page once failed to open)

## tests/helpers
tests/helpers/fake-sentroweb/start-fake-sentroweb.ts — A Sentroweb of our own, made of recorded pages
tests/helpers/fake-sentroweb/fake-sentroweb-types.ts — Its options and what it writes down
tests/helpers/fake-sentroweb/fake-defaults.ts — The options of a site where all goes well
tests/helpers/fake-sentroweb/fake-account.ts — Its made-up sign-in
tests/helpers/fake-sentroweb/search-page.ts — Its page with the search form
tests/helpers/fake-sentroweb/read-sent.ts — What a page sent it
tests/helpers/fake-sentroweb/fixture-text.ts — A recorded page or answer
tests/helpers/fake-sentroweb/fixture-titles.ts — The headings of a recorded result
tests/helpers/fake-sentroweb/set-up-sentroweb-tests.ts — What both browser tests share, with the cleaning up
tests/helpers/fake-sentroweb/test-searches.ts — The made-up searches of the browser tests
tests/helpers/fake-sentroweb/fixtures/confirm-modal.html — The box that asks to confirm the credits
tests/helpers/fake-sentroweb/fixtures/export-modal.html — The box to export the report
tests/helpers/fake-sentroweb/fixtures/login-form.html — The sign-in form
tests/helpers/fake-sentroweb/fixtures/login-page.html — The sign-in page
tests/helpers/fake-sentroweb/fixtures/result-entity-clear.html — The result of an entity without hits
tests/helpers/fake-sentroweb/fixtures/result-entity-match.html — The result of an entity with a hit
tests/helpers/fake-sentroweb/fixtures/result-individual-clear.html — The result of a person without hits
tests/helpers/fake-sentroweb/fixtures/result-individual-match.html — The result of a person with hits
tests/helpers/fake-sentroweb/fixtures/search-entity-clear.json — The answer for an entity without hits
tests/helpers/fake-sentroweb/fixtures/search-entity-match.json — The answer for an entity with a hit
tests/helpers/fake-sentroweb/fixtures/search-individual-clear-with-country.json — The answer for a person with a country, without hits
tests/helpers/fake-sentroweb/fixtures/search-individual-clear.json — The answer for a person without hits
tests/helpers/fake-sentroweb/fixtures/search-individual-match.json — The answer for a person with hits
tests/helpers/fake-sentroweb/fixtures/search-page.html — The page with the search form
tests/run-check-browser.test.ts — The Run check dialog in Chrome: ticks, credits, what is sent, and a phone
tests/sentroweb-client-browser.test.ts — The Sentroweb check in Chrome against a fake site: searches, details, broken forms, signing in
tests/sentroweb-credits-browser.test.ts — The same: credits, a failed press on SEARCH, after sending, privacy
tests/integration/sentroweb-check.test.ts — A whole check with a fake site: results, reports, Admin only, one decision, nothing searched twice, merge
tests/helpers/fake-control.ts — A made-up form control of the public form, for testing the check that marks every wrong question
tests/helpers/fake-form.ts — A made-up form of fake rows for the same check
tests/helpers/fake-row.ts — A made-up question row built from fake controls
tests/helpers/live-doc-arbitraries.ts — Random valid sections, documents and live states for property tests
tests/helpers/template-doc-arbitraries.ts — Random template blocks (fields, sections, repeats whole and broken) for property tests
tests/helpers/make-section-node.ts — makeSectionNode(id, body): one section node as the editor writes it
tests/helpers/find-element.ts — findElement(node, type): the first element of a component in an unrendered React tree, searching every prop
tests/helpers/find-elements.ts — finds elements in the tree a component returns
tests/helpers/hand-made-word-file.ts — A small Word file with any body, relationships and parts, for files nobody would make in Word
tests/helpers/mock-react-hooks.ts — state, refs and effects for calling a component as a function in a test
tests/helpers/stub-react-hooks.ts — stubReactHooks: stand-ins for React state hooks, to call a client component as a function in tests
tests/helpers/fake-graph/create-fake-graph.ts — createFakeGraph(): fetch stand-in answering token and Graph requests from scripted routes (on(method, path, handler)), recording every request, following redirects like fetch, listing unscripted requests (unscripted, expectAllScripted()) and the hosts that got a client_secret (secretHosts())
tests/helpers/fake-graph/expect-all-scripted.ts — expectAllScripted(): for afterEach; undoes the fetch stub and fails the test on a request nobody scripted
tests/helpers/fake-graph/fake-graph-types.ts — types: RecordedRequest, FakeReply, FakeHandler, FakeRoute
tests/helpers/fake-graph/fake-reply-response.ts — the Response a scripted reply stands for
tests/helpers/fake-graph/graph-error-reply.ts — graphErrorReply(status, code): Graph's error answer
tests/helpers/fake-graph/install-fake-graph.ts — installFakeGraph(): a fake Graph put in place of fetch for the test (vi.stubGlobal)
tests/helpers/fake-graph/installed-fakes.ts — the fakes installed in the current test
tests/helpers/fake-graph/match-fake-route.ts — route pattern match (:name, trailing *)
tests/helpers/fake-graph/network-error-reply.ts — networkError(): a deliberate network failure (the fetch rejects)
tests/helpers/fake-graph/paged-replies.ts — pagedReplies(path, pages, deltaLink?): a handler that pages with @odata.nextLink and ends with a deltaLink
tests/helpers/fake-graph/read-fake-body.ts — reads a request body for the record; client_secret is redacted and flagged (sentSecret)
tests/helpers/fake-graph/record-fake-request.ts — turns one fetch call into a RecordedRequest
tests/helpers/fake-graph/throttled-reply.ts — throttledReply(seconds|null, status): 429 (or 503/504) with Retry-After
tests/helpers/with-fixture-lock.ts — holdFixtureLock(): Postgres session advisory lock so Oakcloud-fixture test files run one at a time
tests/helpers/old-backup/build-backup-in-memory.ts — makes a backup the way the versions before 25 Dec 2026 did, to prove such files still restore
tests/helpers/old-backup/build-tar-archive.ts — a ustar archive in memory
tests/helpers/old-backup/bytes-from.ts — all bytes of a stream
tests/helpers/old-backup/entries-of.ts — packed bytes as archive entries
tests/helpers/old-backup/gunzip-bytes.ts — unpacks gzip bytes
tests/helpers/old-backup/gzip-bytes.ts — gzip bytes
tests/helpers/old-backup/open-locked-bytes.ts — opens a locked file held in memory
tests/helpers/old-backup/pieces-of.ts — cuts bytes into chunks
tests/helpers/old-backup/read-restore-archive.ts — reads and checks a backup held in memory
tests/helpers/old-backup/read-tar-entries.ts — files of a ustar archive in memory
tests/helpers/old-backup/seal-backup-bytes.ts — locks backup bytes with the password that is set
tests/helpers/old-backup/seal-locked-backup.ts — the old in-memory seal of a locked file
tests/helpers/old-backup/tar-entry.ts — type of an archive entry in memory
tests/helpers/old-backup/with-file-handle.ts — runs a function on bytes put in a temporary file
tests/helpers/make-live-example.ts — A live document made from a template in a test, with the sections its rules, defaults and these ticks give
tests/helpers/open-live-screen.ts — Puts the live document screen on a page in a real Chrome, with its two actions stood in for
tests/helpers/read-sheet-pages.ts — The letters on each sheet of an editor, by where they are on the screen
tests/helpers/read-pdf-pages.ts — The letters on each page of a PDF
tests/helpers/read-pdf-lines.ts — the letters of each line of each page of a PDF
tests/helpers/cut-table-sections.ts — the sections a table with a row for each director turns into
tests/sheet-people-browser.test.ts — tables with a row for each person, and people that move, on the sheets of the editor against the PDF
tests/helpers/read-margin-ink.ts — how many dark dots each page of a PDF has in its margins, beside the letterhead
tests/helpers/posted-by-form.ts — What a drawn form posts
tests/integration/workspace-restore-safety.test.ts — Credential, marker, cap and missing-file tests
tests/integration/workspace-restore-signing-links.test.ts — A restore never reopens a signing link on an envelope voided or expired since the backup.
tests/integration/catalog-scope-partial.test.ts — Integration tests for the scope-partial rules
tests/integration/esigning-link-resent.test.ts — Integration tests for `LINK_RESENT` and expired status in the view, list and tabs.
tests/integration/partial-from-name.test.ts — Integration tests for section suffixes, archived collisions and the random fallback.
scripts/lib/screens/run-axe.mjs — Injects axe-core into the page and returns serious/critical violations as failures and the rest as warnings.
scripts/list-raw-client-files.mjs — Prints the raw database client allow-list parsed from eslint.config.mjs
tests/integration/search-escaping.test.ts — Literal `%` and `_` search for ACRA and generated documents
tests/integration/contacts-update-type-change.test.ts — Integration tests for that behaviour
tests/integration/helpers/socket-ip-headers.ts — Test helper: builds signed socket-IP headers like server.mjs does
tests/integration/helpers/deadline-of-period.ts — Finds the deadline of a period key
tests/integration/helpers/make-period-fixture.ts — Company and service fixture planned from financial periods
tests/integration/helpers/applied.ts — Test helper that narrows a write result to the applied value
tests/integration/helpers/get-signing-document.ts — GETs one document of a signing link with an optional cookie
tests/integration/helpers/post-signing-form.ts — Posts a urlencoded form to a signing route the way the page does
tests/integration/helpers/sent-signing-envelope.ts — Builds a sent envelope with one made-up signer for the route tests
tests/integration/helpers/signing-constants.ts — Shared origin, grants and route type for the signing route tests
tests/integration/helpers/token-from-link.ts — Extracts the clear token from a signing link URL
tests/integration/write-audit-ip-scope.test.ts — Integration test: a backup-lock audit keeps the IP only in the originating workspace
tests/integration/forms-public-bad-file.test.ts — Integration tests for a bad file on save, upload and submit, notices, and the dropdown nit.
tests/integration/workspace-restore-older.test.ts — New tests for older, required-column, and newer or unknown backups
tests/integration/agency-approval-flow.test.ts — integration: billing and delete proposals through applyProposal need the underlying permission
tests/integration/agent-act-guards.test.ts — integration: each guarded service passes only its own act tool (8 acts) and refuses other agents
tests/integration/contacts-similar-names.test.ts — Integration test: loose name matching in Review duplicates and the Add contact possible-match check
tests/integration/flash-and-new-row-ids.test.ts — Tests that a redirecting save leaves a flash message and saves that add a row return its id
tests/integration/mcp-act-ctx.test.ts — integration: runMcpTool gives agentAct only to act tools; act inputs carry idempotencyKey; one act never opens another tool's guard
tests/integration/mcp-act-email.test.ts — integration: send_client_email recipients, refusals and outbox
tests/integration/mcp-act-receipts.test.ts — integration: act idempotency receipts run once and replay
tests/integration/mcp-act-remind-success.test.ts — integration: remind_signers and remind_form_draft run to success as an agent through runMcpTool
tests/integration/mcp-act-sends.test.ts — integration: act tools that send document requests, reminders and signer and draft nudges
tests/integration/mcp-billing-agency.test.ts — integration: billing act tool and billing proposals with approver checks
tests/integration/mcp-delete-settings-backup.test.ts — integration: delete, setting and backup proposals and their appliers
tests/integration/mcp-member-proposals.test.ts — integration: team-member proposals and the agent rules at proposal and apply time
tests/integration/shareholder-total.test.ts — Integration test: a company's shareholdings cannot total more than 100 %
tests/integration/validation-gaps.test.ts — Integration test: Create task, Add contact possible-match warning and choice-question rules enforced on save
scripts/e2e/flows/f13-reveal-id-number.mjs — flow 13: a contact ID number needs a reason to reveal, then hides on Hide now
scripts/e2e/flows/f14-edit-company-keeps-values.mjs — flow 14: an edit company error keeps the financial year end and every typed value, then saves once fixed
scripts/e2e/flows/f15-type-date-keeps-value.mjs — flow 15: a date typed key by key into the task due date box is kept whole
tests/helpers/open-generate-screen.ts — Puts Generate documents on a page made from a string, with the real server functions behind its actions, for the person ctx() names: no server and no network
tests/helpers/open-envelope-screen.ts — Puts step 2 of the New envelope screen on a page made from a string, with the real server actions behind it
tests/helpers/open-template-screen.ts — Puts the page of a template, or the editor of a library section, in Chrome without a server
tests/helpers/resolution-live-cases.ts — Lists of resolutions in any order, on or off, and the documents they give, for property tests
tests/live-paper-browser.test.ts — Property test in Chrome: the page on screen breaks its lines where the made document does
tests/effective-date-browser.test.ts — The effective date of a draft in Chrome: the banner and its way to the field, the press into the agreement, and the words and back
tests/sheet-breaks-browser.test.ts — Property test in Chrome: every sheet of a live document has the words of that page of its PDF
tests/sheet-editors-browser.test.ts — The same for a template, a section of the library and an older made document
tests/sheet-print-browser.test.ts — The browser's own Print gives the sheets alone, each on a page
tests/screen-as-print-browser.test.ts — Headings with their words, line breaks in answers, tables for each person and the letterhead's font, on the sheets as in the PDF
tests/sheet-keys-browser.test.ts — Arrows, selecting, Undo and the cursor's place where a paragraph goes over to the next sheet
tests/toast-above-bar-browser.test.ts — In Chrome: messages never cover the floating bar or the save bar of a page, whatever their number, length and window
tests/helpers/show-screen-code.ts — Puts a screen, with the app's own styles, on a page made from a string: no server and no network

## template files restore
scripts/migration/migrate/modules/docs/read-template-content-json.ts — Reads the editor JSON of templates and sections from the source.
scripts/migration/migrate/modules/docs/copy-template-files.ts — Copies Word template files to their recorded keys during an import.
scripts/migration/migrate/modules/docs/read-agreement-copies.ts — Each service's copy of its scope of work in the source workspace, for the Word files they name
tests/migration/template-files/template-files.test.ts — Template file collection, copy rules and import step tests.
tests/integration/oakcloud-template-files-restore.test.ts — Restore template files from a small real backup: only missing, matching files.

## template files in backups
tests/integration/workspace-backup-template-files.test.ts — Workspace backup and restore carry Word template files.
tests/migration/template-files/restoring-view.test.ts — The restoring flag on the import view.

## scripts/deadlines
scripts/deadlines/regenerate-deadlines.ts — Makes the deadlines that were never generated, through the daily reconcile (dry run by default, --apply to change, --out required for the ids-only report)
scripts/deadlines/lib/parse-regenerate-args.ts — Reads the regeneration script arguments (--out, --dry-run, --apply, --workspace)
scripts/deadlines/lib/regenerate-report-types.ts — Shape of the regeneration report (ids, counts and reason codes only)
scripts/deadlines/lib/regenerate-deadlines.ts — Dry-runs or applies the regeneration for each workspace and writes the report
scripts/deadlines/lib/describe-service-regeneration.ts — Dry run for one service: what the reconcile would add, link and cancel, with reason codes
scripts/deadlines/lib/apply-service-regeneration.ts — Runs the reconcile for one service and reports what it did
scripts/deadlines/lib/list-companies-without-service.ts — Ids of companies with a year end and no active service
scripts/deadlines/lib/write-regenerate-audit.ts — Writes the per-workspace audit row of an apply run (counts only)

## tests (deadline regeneration)
tests/integration/deadline-regeneration.test.ts — Service copied in without rule rows gets rules and deadlines, linking, displays and the regeneration script
tests/scripts/regenerate-args.test.ts — Reads the regeneration script arguments
tests/scripts/build-nationality-report.test.ts — Tests for the nationality cleanup report and arguments
tests/scripts/convert-word-any-file.invariants.test.ts — Any mix of margins, tabs, indents, lists and tables is held, or really prints as in Word
tests/scripts/convert-word-compare-print.test.ts — What the print comparison sees: columns, drawn lines, bold, fonts, colours and pages
tests/scripts/convert-word-conditions-print.test.ts — Text that prints only on a condition is printed and compared, an empty line on one stays, and what no case prints holds the version
tests/scripts/convert-word-prints-equal.test.ts — Made-up Word files print the same in Oakportal, as PDF and as its own Word file, whoever fills them in
tests/scripts/convert-word-agreement-print.test.ts — The fee table, scope of work and places to sign of an engagement letter print as in Word, as PDF and as Word file
tests/integration/list-sorting.test.ts — Integration test: company and contact lists sort without regard to capitals and by column, across pages
tests/integration/deadline-list-sort.test.ts — Tests for deadline-list-sort
tests/integration/service-deadline-setup.test.ts — Tests for service-deadline-setup
tests/integration/task-resume-sort.test.ts — Tests for task-resume-sort
tests/integration/deadline-list-sort-order.test.ts — Tests for deadline-list-sort-order
tests/integration/vault-esign-lists.test.ts — integration tests for the vault queue sort, company-limited contact options, indexed text, and the envelope list sort

## scripts/contacts/lib
scripts/contacts/lib/build-nationality-report.ts — builds the dry-run report that maps free-text nationalities to countries
scripts/contacts/lib/parse-nationality-args.ts — reads the nationality cleanup arguments (--out, --workspace; no apply option)

## scripts/contacts
scripts/contacts/map-nationalities.ts — dry-run only: reads contact nationalities and writes the proposed country mapping to a report file

## word template extras tests
tests/integration/generated-document-imported-word.test.ts — Tests for the Word file an Oakcloud generated document was imported with.
tests/integration/word-template-person-answers.test.ts — Tests for per-person answers for a Word template.
tests/migration/template-files/generated-files.test.ts — Tests for collectGeneratedAssets.
scripts/migration/migrate/modules/docs/read-generated-document-assets.ts — The Word file each generated document of the source workspace points at.
tests/lint/server-guards.invariants.test.ts — Static check: every server action and staff route reads the signed-in context, e-sign guards allow only draft or live
tests/lint/schema.invariants.test.ts — Static check of the Prisma schema: workspace indexes, money columns, precision, ids, secret-looking columns
tests/integration/database-constraints.invariants.test.ts — Reads the test database catalogue: unique keys, workspace indexes, delete rules, float columns, check constraints
tests/integration/document-versions-schema.test.ts — Version tables and directors' fees: unique keys, workspace links, cascades, kept files, live state round trip, backup and restore
tests/integration/document-versions.test.ts — Document versions on the real database: kept on every write, compare, restore and back, refusals, page size, files, purge, audit
tests/integration/duplicate-template.test.ts — Duplicate template: equal but for name, ids and version; independence, own Word file, clean-up on failure and refusals
tests/integration/document-references.test.ts — A reference to a section that is off stops finalising until the text is mended; an edited document keeps its font, numbers and page breaks

## SharePoint (Phase 9.3)
tests/helpers/fake-drive/fake-children-reply.ts — fake drive: a folder's children, paged by $top with an @odata.nextLink and $skiptoken
tests/helpers/fake-drive/fake-drive-get.ts — fake drive: GET item, children (paged with $top and @odata.nextLink), by name, search, and content (302 to the download host)
tests/helpers/fake-drive/fake-drive-post.ts — fake drive: POST new folder and createUploadSession (both refuse anything but conflictBehavior=fail; a clash is 409 for a folder, and shows at the last fragment for a file)
tests/helpers/fake-drive/fake-app-id.ts — the app id the fake library gives files made through the code under test
tests/helpers/fake-drive/fake-upload-cancel.ts — fake drive: DELETE of an upload session
tests/helpers/fake-drive/fake-upload-status.ts — fake drive: GET of an upload session (the next byte it expects, or 404)
tests/helpers/fake-drive/fake-drive-types.ts — types: FakeItem, UploadSession, FakeDrive
tests/helpers/fake-drive/fake-item-json.ts — fakeItemJson(): a driveItem as Graph answers it, with its quickXorHash
tests/helpers/fake-drive/fake-upload-fragment.ts — fake drive: one upload-session fragment as Graph documents it (in order, 320 KiB multiples, 416 for a repeat, 409 at the last fragment, 404 for a gone session, can lose one reply)
tests/helpers/fake-drive/install-fake-drive.ts — installFakeDrive(): fake Graph with a working document library, its site and library names, and download host
tests/helpers/fake-drive/new-fake-drive.ts — newFakeDrive(): an empty library with a root folder
tests/helpers/public-option.ts — publicOption(value, label, extra): a made-up public choice option for tests
tests/integration/forms-builder-options.test.ts — Integration: the option rows and choice settings saved from the builder; linking a list
tests/integration/forms-choices.test.ts — Integration: choices through the public form (Other text, nested picks, locked, rules, minimum, own answer, linked list, draft)
tests/integration/forms-option-lists.test.ts — Integration: option lists (make, replace, rename, delete, usage, built-in lists, SSIC, linked questions)
tests/integration/forms-receipt.test.ts — Integration tests for receipt tokens, the respondent PDF route, email me a copy and the confirmation page
tests/integration/forms-response-delete.test.ts — Integration tests for deleting a response or one attachment
tests/integration/forms-response-export.test.ts — Integration tests for the Excel export
tests/integration/forms-response-pdf.test.ts — Integration tests for the staff response PDF in real Chrome: a real PDF named by the naming setting
tests/integration/forms-responses-list.test.ts — Integration tests for the responses list: filters, search, paging, columns
tests/integration/forms-responses-tab.test.ts — Integration tests that the Responses tab's filter output and the export route work with no dates in the address
tests/integration/forms-review-state.test.ts — Integration tests for review states, tags and their history
tests/integration/forms-signature.test.ts — Integration: a drawn signature on the public form (PNG stored whole, typed name, refusals)
tests/integration/forms-staff-notice.test.ts — Integration tests for the staff email on submit (mail mocked, never to the respondent)
tests/integration/helpers/complete-envelope.ts — a sent and signed envelope that completes, for filing tests
tests/integration/helpers/wait-for-lock.ts — Waits until another connection waits for a lock the test holds
tests/integration/helpers/sent-field-envelope.ts — A sent envelope with any documents, signers and boxes, and the ways to act as each signer
tests/integration/helpers/session-version-of.ts — The version of a signer's page as it stands now, for consent and decline calls
tests/integration/helpers/make-sharepoint-connector.ts — an enabled default Microsoft 365 connector with made-up settings
tests/integration/helpers/mail-leaves.ts — Test double: writes mail to the outbox but reports it as sent by smtp
tests/integration/helpers/make-response-fixture.ts — A workspace with one staff member (all forms permissions unless given), a made-up published form with a name, a company, an email question
tests/integration/sharepoint-company-folder.test.ts — folder suggestions, link at any depth inside the clients folder, create, the clients folder setting, unlink, re-verify, refusals, permissions and audit
tests/integration/sharepoint-filing-rules.test.ts — the off switch, filings waiting while it is off, a replaced connector, same-size files that are not ours, two workspaces, two runs at once, one-at-a-time claims, a late success, a stale name after a reroute, review at once, library and path limits
tests/integration/sharepoint-plain-words.test.ts — SharePoint refusals in plain words for folders and the picker; adding several picked files one at a time, partial failure, taking back a fresh draft
tests/integration/sharepoint-filing.test.ts — queueing on completion, orphan routing, claim and lease, upload, name clash, lost answer, retries, limits, retry and resolve
tests/integration/sharepoint-picker.test.ts — picker browse limit (the clients folder), paths and pages, the unlinked company, reading a PDF, copying it into an envelope as SHAREPOINT
tests/helpers/fake-graph/script-fake-calendar.ts — scriptFakeCalendar(): the fake Graph behaves like one mailbox's calendars and events (list, create, tagged event list that honours $filter and $expand, PATCH, DELETE, 404 for a missing event) over plain data a test can read
tests/integration/firm-calendar-sync.test.ts — Firm calendar service on the demo database and the fake Graph: window, closed statuses, moving a date, take over after a restore, a failed clean-up of the old calendar is retried, foreign events, permission, tasks, job registration
tests/integration/forms-imported-choices.test.ts — Imported choices: client page, submit, response, PDF, draft, preview and builder saves
tests/integration/forms-imported-options.test.ts — Saving an imported question keeps its stored options and condition
tests/integration/forms-read-only-required.test.ts — A required read-only or hidden question never blocks a client, and prefilled values stay
tests/integration/forms-repeat-builder.test.ts — Tests: add, save, remove, move and permission for repeating sections in the builder
tests/integration/forms-repeat.test.ts — Tests: repeating sections on the public form: add and remove by post, submit and read back, per-entry checks, ID numbers, imported answers
tests/integration/forms-restore-title.test.ts — Restoring a form from the bin runs the title check
tests/integration/forms-unsupported-conditions.test.ts — Publishing and preview with rules Oakportal cannot check
tests/integration/partial-draft-wording.test.ts — Section saves with no wording keep the draft or published wording; a stale page cannot overwrite a colleague's section
tests/integration/weekend-days-preview.test.ts — Weekend-day preview: matches the real re-dating and writes nothing
tests/integration/esigning-mail-off.test.ts — Tests that mail kept in the local outbox is never recorded as emailed
tests/integration/esigning-first-email.test.ts — Tests that the header reminder and daily job send the invitation to a signer never reached, and the shared-link certificate wording
tests/integration/esigning-list-company.test.ts — Integration test: the envelope list's Company search narrows the rows and every tab count, and combines with the search and the top-bar company
tests/integration/esigning-outbound-order.test.ts — Tests the review step names a shared address in the order the completion mail does
tests/integration/esigning-pinned-signers.test.ts — integration tests for pinning signers: audit, repeats, permissions, workspaces, archived contacts
tests/integration/full-id-numbers.test.ts — Full ID numbers print in documents; stored data, audit and vault text stay masked, unlabelled passport numbers too
tests/integration/generation-sections.test.ts — Sections in a batch: what is asked, missing and audited, who may tick, versions, 25 companies, drafts
tests/integration/generation-company-answers.test.ts — Each company's own people and fees in a batch: what is offered, refused, printed and stored
tests/integration/generation-field-keys.test.ts — A list entry is never offered as a shared value
tests/integration/generation-parties.test.ts — People offered, searched (with what tells two apart), checked and printed for people lists
tests/integration/generation-typed-values.test.ts — Typed values print by their field type (the same across a batch), stored types refuse bad values, saved types survive a template save
tests/integration/template-field-types.test.ts — Saving a template's field types
tests/helpers/fake-graph/calendar-of-path.ts — calendarOfPath(): the calendar id in a recorded events path
tests/helpers/fake-graph/event-in-calendar.ts — eventInCalendar(): whether a held event is in the calendar a request names
tests/work-screen-assets.test.ts — Tests the work screens' style rules and screen paths that a render test cannot see
tests/decrypt-importers.test.ts — Only named files may import the ID number decrypt
tests/leaving-by-back-browser.test.ts — Tests: Back, Back twice, Forward and Log out ask on a page with unsaved work, in Chrome, with the Navigation API and without
tests/kept-form-redirect-browser.test.ts — Tests in Chrome: a page a form's action leads to opens at its top
tests/insert-date-browser.test.ts — Tests: a date and its look picked in Insert field, in Chrome
tests/integration/forms-canvas-actions.test.ts — Test: builder canvas actions on questions
tests/integration/forms-conditions-groups.test.ts — Test: saving show or hide rules made of groups
tests/integration/forms-manage.test.ts — Test: managing a form as a whole
tests/integration/forms-readiness.test.ts — Test: publish readiness for a form
tests/integration/forms-settings-save.test.ts — Test: saving the form settings cards
tests/integration/forms-setup-save.test.ts — Test: question panel saves (setup, key rename, type change, summary switch) against the database
tests/integration/picker-documents-paging.test.ts — server paging and search of the step 1 document lists
tests/integration/sharepoint-folder-browse.test.ts — browse, search and create of client folders against a fake drive
tests/integration/sharepoint-folder-trail.test.ts — the folder path and library name
tests/integration/esigning-send-needs-signature.test.ts — Tests that sending is refused, and nothing is mailed, when a document has no signature field
tests/integration/forms-response-link.test.ts — Link contact on a form response against the real database: search, link, change, remove, permissions
tests/integration/forms-response-search-contact.test.ts — Responses search by the linked contact: own, intake and personal-link contact, removed links, contacts:read
tests/integration/template-versions.test.ts — Template versions on the real database: kept on every write, restore and back, two saves at once, purge, Word files
tests/integration/template-version-writers.test.ts — Runs every file that writes a template or section and reads its version back
tests/integration/section-clipboard-browser.test.ts — Sections copied, cut, pasted and undone in a real Chrome with its clipboard and keyboard (skipped without Chrome)
tests/integration/partial-versions.test.ts — Library section versions on the real database, and the sections a template version was kept with
tests/lint/template-versions-kept.test.ts — Every file that writes a template or section also keeps its version, or is on a reasoned list
tests/lint/document-versions-kept.test.ts — Every file that writes a generated document's text also keeps its version, or is on a reasoned list
tests/lint/list-version-writers.ts — Every app file that writes a template or section, and whether it calls the function that keeps the version

## Word converter
tests/helpers/word-sample.ts — Pieces of made-up Word files for the converter's tests, in the shapes Oakcloud writes them
tests/integration/convert-word-template.test.ts — Making an Oakportal version: turned off, report kept, Word template untouched, refusals, workspaces, sample PDF
tests/integration/switch-template.test.ts — Use this one and going back, turning on and off, what stops it, races, permissions, open batches and runs, the Word file and the recycle bin
tests/integration/older-conversions.test.ts — Older conversions: what can be done from each state of the Word template, who is told, which are listed, and closing after a correction by hand
tests/integration/convert-word-templates-script.test.ts — The script that moves Word templates, step by step: dry run, convert, switch, remove, what holds each, a failure halfway, permissions, arguments
tests/integration/convert-word-templates-remove.test.ts — Which replaced Word templates may go to the recycle bin, and which print comparisons are believed
tests/integration/convert-word-templates-safety.test.ts — The same script when things are not as it left them: what differs in print, changes made at that moment, approvals, the report file, undo, older converters, two runs at once
tests/integration/bin-replaced-word-template.test.ts — A Word template whose Oakportal version took its place stays in the recycle bin through the nightly clean-up until a person deletes it
tests/integration/agreement-letter-oakportal.test.ts — An engagement letter from an Oakportal template: same amounts as the Word letter, read again from its agreement, size limit, signing blocks, refusal without an agreement (skipped without Chrome)
tests/integration/helpers/store-word-template.ts — A made-up Word template with its file in storage
tests/helpers/agreement-letter-sample.ts — A made-up engagement letter in Word with every kind of control a real one has, its fee table laid out in one of three ways
tests/helpers/any-word-file.ts — Made-up Word files at random: margins, tabs, indents, lists, styles, colours and tables whose rows repeat
tests/helpers/can-print-both.ts — Whether this computer has both Chrome and LibreOffice, so that a test can really print with them
tests/helpers/convert-sample.ts — Converts a made-up Word file, its sections numbered s1, s2 and so on
tests/scripts/convert-word-version-problems.test.ts — Tests that every note of the converter has plain words and holds the version, but for the three proven harmless
tests/survey-word-templates.test.ts — Test: the survey counts tags and codes and prints no wording
scripts/dev/lib/survey-word-templates.ts — The report of what each file uses and what converting it would find: one line a file, by number, then how many files have each report code and each control tag
scripts/dev/survey-word-templates.ts — Counts what Word templates use and what converting them would report; no wording, no database

## scripts/migration/convert-word
scripts/migration/convert-word-templates.ts — Moves a workspace from its Word templates to Oakportal versions, one step a run: dry run, --apply, --switch, --remove or --undo
scripts/migration/convert-word/compare-lines.ts — Compares two prints line by line: how far each letter moved, how it looks, what is drawn, and in which kind of thing each differing line is
scripts/migration/convert-word/compare-print.ts — Prints the Word template and the converted one from the same made-up answers and compares where each line stands and how it looks
scripts/migration/convert-word/conversion-note-codes.ts — The kinds of thing a conversion found, each once, as codes without wording
scripts/migration/convert-word/conversion-problems.ts — What is kept with a version read against its Word template as it is now: why it does not show that the version may stand for it, for --switch and --remove
scripts/migration/convert-word/convert-code-words.ts — What each code of the report says in plain words, and which codes a person may set aside with --approve
scripts/migration/convert-word/convert-one-template.ts — Makes the Oakportal version of one Word template that has none; with --again also where an older converter made it and nobody touched it
scripts/migration/convert-word/convert-report-text.ts — The summary at the end of a run: how many Word templates stand where, and how many have each code
scripts/migration/convert-word/convert-report-types.ts — Types of the report: the steps, where a Word template stands, and the lines of the report file
scripts/migration/convert-word/cover-conditions.ts — The fewest sets of answers that make every condition hold once that holds in none of the cases printed already
scripts/migration/convert-word/font-family-of.ts — The font of the list a PDF's font name stands for ("BAAAAA+LiberationSans-Bold" is arial), under its own name or that of the free font with the same widths; the bare name for any other
scripts/migration/convert-word/is-dark-colour.ts — Whether a colour of a PDF (#rrggbb) prints as black: Oakportal's text is a very dark grey, Word's is black
scripts/migration/convert-word/is-named-by-draft.ts — Whether anybody's saved draft of the Generate wizard names a template
scripts/migration/convert-word/join-strokes.ts — Joins drawn pieces that lie in one line into one, as programs cut them differently
scripts/migration/convert-word/line-places.ts — Says for a printed line which kind of thing of the converted page it is in, by its words; these go no further
scripts/migration/convert-word/list-template-needs.ts — What still needs a Word template that was replaced, as codes: open agreements, draft envelopes, automations, presets, wizard drafts, unfinished documents
scripts/migration/convert-word/new-entry.ts — The report entry of one Word template, empty but for what is given
scripts/migration/convert-word/newest-version-of.ts — The newest Oakportal version made from the Word file a template has now, also one in the recycle bin, or null
scripts/migration/convert-word/note-words.ts — What each kind of conversion note means for what prints, in plain words, and the few that change nothing
scripts/migration/convert-word/open-pdf.ts — Opens a PDF to be read, with the names of its fonts
scripts/migration/convert-word/open-report-file.ts — Opens a new report file before anything changes and writes it line by line; never writes over an earlier report
scripts/migration/convert-word/pair-lines.ts — Pairs the lines with the same words in two prints, in order, as many as can be
scripts/migration/convert-word/parse-convert-args.ts — Reads the script's command line, one step at a time, and holds its usage text
scripts/migration/convert-word/pdf-letters.ts — The letters of a printed line as both programs can agree on them: ligatures apart, and one sign for every bullet
scripts/migration/convert-word/print-cases.ts — The made-up answers both templates are printed with: everything filled, nothing optional filled, one person, three people, and what prints only on a condition none of these met
scripts/migration/convert-word/print-problems.ts — Why a kept print comparison does not show that a version prints as in Word, as codes; another version of the comparison is not believed
scripts/migration/convert-word/print-result-text.ts — How the two prints compare: one line for each set of answers, and under one that differs what kinds of line do, in which way, and where a shift began
scripts/migration/convert-word/print-samples.ts — The Word template and the converted one as PDFs, once for each set of made-up answers
scripts/migration/convert-word/read-pdf-lines.ts — The printed lines of a PDF with the place and look of every letter, and the lines drawn on its pages
scripts/migration/convert-word/read-pdf-marks.ts — Every letter of one PDF page and everything drawn on it, in the order the file draws them
scripts/migration/convert-word/read-switch-report.ts — What a --switch run's report was about to switch, last one first, for an undo; refuses any other file
scripts/migration/convert-word/read-word-template-stage.ts — Where a Word template stands now (to convert, to switch, held or replaced), what holds it up, and the planned switch
scripts/migration/convert-word/remove-word-template.ts — Moves a replaced Word template to the recycle bin when its version is known to be equal or approved and nothing needs it, checked again under the locks
scripts/migration/convert-word/replaced-problems.ts — Why a replaced Word template has to be kept: another file, no equal print, or an edit from before the switch, but for what a person approved
scripts/migration/convert-word/report-entry-text.ts — One template of the report as printed: its ids, what became of it, and why
scripts/migration/convert-word/require-known-approvals.ts — Refuses the run when an approved id is not the newest version of one of the Word templates
scripts/migration/convert-word/require-same-stage.ts — Refuses when a template no longer stands where it stood when the decision was made
scripts/migration/convert-word/run-convert-command.ts — One call of the script: reads its arguments and files, runs the step, prints each template and returns the exit code
scripts/migration/convert-word/run-convert-step.ts — Runs one step over every Word template of a workspace, or an undo over one report; one that fails is reported and the rest go on
scripts/migration/convert-word/sample-html.ts — The printable page of a converted template, as it is stored, filled with the made-up answers its Word file was filled with (sample-fill.ts)
scripts/migration/convert-word/staff-ctx.ts — The named staff user as the one who makes the changes; refuses somebody who is not an active member
scripts/migration/convert-word/stray-strokes.ts — The drawn lines of one of two prints that have no like in the other: how many, of which kind and in which way they differ
scripts/migration/convert-word/stroke-kind.ts — What a drawn line of a page is, by what is around it: the edge of a table, under words, beside words or the line of a paragraph
scripts/migration/convert-word/switch-plan-codes.ts — What in a planned switch is a reason not to make it: an automation that does not fit, a stop, or a run under way
scripts/migration/convert-word/switch-word-template.ts — Puts a version in its Word template's place when nothing holds it or a person approved it, after writing the line an undo needs
scripts/migration/convert-word/try-conversion.ts — What converting a Word template would find, without making anything
scripts/migration/convert-word/undo-switch.ts — Puts a Word template back in the place a run gave to its version, unless the version changed since or something needs it
scripts/migration/convert-word/version-problems.ts — Why a conversion report does not let a version take its Word template's place by itself, as codes and in plain words

## Fonts and sizes of documents
tests/helpers/knows-print-before-fonts.ts — The last commit before documents could have fonts, and whether this copy of the repository still has it
tests/helpers/load-print-before-fonts.ts — Builds the printing code as it was in that commit, to compare what is printed now against
tests/helpers/print-own-word-file.ts — The Word file Oakportal makes of the printable page of a converted template, printed by LibreOffice
tests/helpers/printable-word.ts — A made-up Word file that is whole enough for LibreOffice to print
tests/helpers/read-pdf-fonts.ts — How many pages a PDF has, and the names of the fonts inside it
tests/helpers/rich-word-file.ts — A Word file made by LibreOffice with header, footer, footnote, link, pictures, chart and an embedded font
tests/helpers/same-print.ts — What a print comparison says of two prints that are the same, or differ as given
tests/helpers/texts-of-pdf.ts — What stands where in a PDF by pdf.js's own list of texts, a second opinion beside the print comparison
tests/helpers/without-installed-fonts.ts — Runs something as on a server that has none of the document fonts installed
tests/helpers/word-lost-looks.ts — Made-up Word files with looks Oakportal has not, each with the note that has to hold it
tests/helpers/word-print-bodies.ts — Made-up Word files that must print in Oakportal as they do in Word
tests/helpers/typed-lines-resolution-doc.ts — The seeded resolution as it was before signature blocks, with typed lines
tests/helpers/word-print-shapes.ts — More made-up Word files that must print as in Word: numbers, rows over pages, lines through text, colours
tests/helpers/resolution-word-file.ts — A made-up directors' resolution in Word with a date in three parts and numbered resolutions
tests/helpers/as-old-conversion.ts — Turns a converted text into what the first converter stored
tests/integration/document-fonts.test.ts — An edited document keeps its fonts in its page, Word file and history; a template is stored with its font and refused with another
tests/integration/date-pick-heard-browser.test.ts — In Chrome: a calendar pick reaches a parent's React onChange, and the form closing card warns and asks
tests/integration/letter-controls-browser.test.ts — The font and size controls in a real Chrome: Undo, mixed selections, pasting from Word, the keyboard, a phone (skipped without Chrome)
tests/integration/finalised-keeps-its-paper.test.ts — A finalised or sent document from before keeps its stored PDF, text and Word file
tests/integration/older-documents-print.invariants.test.ts — Property tests against the code of before: documents and templates from before fonts print the same, also after an edit elsewhere
tests/integration/converted-before-exact-print.invariants.test.ts — Templates converted before their tables printed to the point print the same page, Word file and PDF as with the code of then
tests/integration/older-documents-stored.test.ts — Stored documents from before fonts keep their look when edited, compared, restored and downloaded as Word

## Company record in Generate
tests/integration/generation-contact-privacy.test.ts — Somebody who may not read contacts learns no contact detail from the section rules or from what is missing
tests/integration/generation-record-changes.test.ts — A record value changed for one batch prints for that company only, is refused where it may not be changed, and leaves the record as it is
tests/integration/generation-record-values.test.ts — What the company record card shows is what the documents print, who sees what, and how many queries it takes
tests/integration/helpers/make-record-fixture.ts — A workspace with a person who may read contacts and one who may not, companies, and templates of both kinds that print the given fields
tests/integration/helpers/printed-record-values.ts — What a document made from those templates says for each field, null for a marked blank
tests/integration/intake-agent-plain-words.test.ts — integration tests: an agent's task in plain words, by the viewer's rights, for a foreign company too
tests/integration/generation-list-and-drafts.test.ts — Tests unfinished generations in the list, its pages and sorts, and the workflow of a made draft
tests/integration/resolution-word-print.test.ts — Tests that a Word resolution prints the same in PDF and Word, converted now or before, and that drafts are mended and finalised documents are not
tests/integration/setup-people.test.ts — Tests picking anybody for a list of people of one document
tests/integration/setup-people-browser.test.ts — The order of people before a document is made, kept in its draft, and the rows on the lines of the sections, in a real Chrome
tests/integration/finalise-stops.test.ts — A missing section, a scope of work and old dates stop a draft in the same words for Finalise, envelope, automation, count and page
tests/integration/repaired-sections.test.ts — Dates in parts inside library sections and scopes of work, in new documents and older drafts
tests/integration/drafts-and-a-clearing.test.ts — A draft before, during and after a clearing, its Undo and the purge
tests/integration/clearing-presets-and-names.test.ts — A preset across a clearing, Undo and the purge; a section given the name of one in the bin before Undo
tests/integration/word-file-fault.test.ts — A Word file that can't be read just now is never taken for a lost one, and offers nothing
tests/integration/word-letter-notice.test.ts — A Word letter whose file holds a notice is stopped at every way out

## Word sections and scopes of work
tests/integration/scope-wording.test.ts — A Word scope in the library and both Oakcloud notices in an agreement print their wording; a missing file is offered the current one
tests/integration/scope-wording.invariants.test.ts — Property test: no letter ever prints a notice of a Word file, over all states of the copy, the file and Setup
tests/integration/final-letter-scope.test.ts — A letter that is final but not signed never goes out with the wording from before; what a client agreed to never changes
tests/integration/effective-scope.test.ts — An agreement in effect whose scope of work is lost takes the current wording for new documents, and goes back when its file returns
tests/integration/take-scope.invariants.test.ts — Property test: when other wording may be taken, over all states of the agreement, its copy, its file and its envelope
tests/integration/agreement-word-files.test.ts — Backup, restore and import carry the Word files only an agreement names
tests/integration/convert-word-sections.test.ts — Convert, Convert all, undo by restoring, refusals
tests/integration/helpers/make-scope-fixture.ts — A workspace with a service, its scope of work as text or Word, a letter and agreements with any copy

## Section library
tests/helpers/library-print-sample.ts — The wording of six library sections
tests/helpers/main-rows.json — Rows of a wizard draft, a made draft and an open batch as the code before lists of sections wrote them (45d23b1f), made-up data
tests/integration/section-library.test.ts — Integration: add, publish, save a template's section to the library, and made documents that never change
tests/integration/section-library-review.test.ts — Integration: no signature block in a scope of work, who sees names, HTML and Word templates counted, and words that are kept
tests/integration/word-section-library.test.ts — Integration: a Word section in the library: what Convert keeps, no signature in a scope, who sees names, where it is used, its history, lines to sign, and backup and older backup
tests/integration/section-where-used.invariants.test.ts — Property test: where a section is used, for any set of templates, sections inside sections and standard resolutions
tests/old-section-addresses.test.ts — Test: /setup/partials leads to the same page under /setup/sections

## Clearing templates
scripts/setup/clear-templates.ts — Remove all but… from a shell: dry run, --apply or --undo, only with a fresh copy of the database
scripts/setup/clear-templates/assert-copy-is-now.ts — Refuses when a template or section is not in the copy as it is now
scripts/setup/clear-templates/clear-plan-text.ts — What would go, in ids and counts
scripts/setup/clear-templates/dump-cursor.ts — Reads a pg_dump file front to back in small pieces
scripts/setup/clear-templates/list-tables.ts — The tables of the database, each of which has to be in the copy
scripts/setup/clear-templates/parse-clear-args.ts — Its arguments
scripts/setup/clear-templates/read-copy.ts — Checks age, database and wholeness of the copy, and gives its templates and sections
scripts/setup/clear-templates/read-dump-head.ts — The front of a pg_dump file: its database and what is in it
scripts/setup/clear-templates/read-dump-tables.ts — The rows of some tables in it, going through the whole file
scripts/setup/clear-templates/run-clear-command.ts — One call of the script
tests/integration/clear-templates.test.ts — Clearing: locks, undo gives back the same rows, documents byte for byte, two at once, a save and a start meanwhile, purge
tests/integration/clear-templates-script.test.ts — The script: dry run, apply, undo, no names, and every copy it refuses
tests/integration/cleared-template-pointers.test.ts — Drafts, presets, runs, automations, services and Score once a template is gone
tests/integration/clearing-joins.test.ts — A clearing, the purge, Undo and a backup beside the section library and scopes of work that are Word files
tests/integration/after-a-clearing.test.ts — An envelope out for signing, a copy of it, an older version and a SharePoint filing after a clearing and a purge
tests/integration/converted-sections-print.test.ts — Tests: a template converted from Word with repeated and nested sections prints the same text, pages and fonts to PDF and Word
tests/integration/forged-sections.test.ts — Tests: seals that are forged or of another document are refused, and nothing is stored
tests/integration/missing-sections.test.ts — No document without one of its sections: restore, start, make, finalise, send, automations, Score and the purge
tests/integration/missing-sections.invariants.test.ts — The same over random templates, sections, clearings, restores and purges
tests/integration/resolutions-place.test.ts — Tests: numbered sections go where the template keeps its place for resolutions, and its headline is known
tests/integration/added-above-signatures.test.ts — Tests: a resolution added before or after Generate stands above the signatures on the page, in the PDF and in Word
tests/integration/rows-of-main.test.ts — Tests: drafts and batches stored by the code before lists of sections open, change and finalise
tests/integration/taken-out-people-keep-words.test.ts — Tests: what was written about somebody taken out comes back with them, also after Generate
tests/integration/typed-words-stay.invariants.test.ts — Tests: words typed in an added section print or are named, whatever happens to the library
tests/integration/library-questions.invariants.test.ts — Tests: a saved draft keeps its words when a library section loses or gains questions
tests/integration/helpers/make-clear-fixture.ts — A workspace to clear, with everything that locks templates and sections
tests/integration/helpers/plan-clearing.ts — What a clearing that keeps only some would move
tests/integration/helpers/make-dump.ts — A pg_dump file of the test database, whole or without the data of some tables
tests/integration/helpers/make-setup-page.ts — The page Fill in and edit as a model without a browser: type, add, read again, reload, generate
