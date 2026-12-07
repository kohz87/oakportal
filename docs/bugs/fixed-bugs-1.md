# Fixed bugs, commits 1 to 67 (part A)

What this is: every bug fix found in the first 67 non-merge commits on main (`git log main --no-merges --reverse`), with the test that pins it.
How to read it: one row per distinct bug, in commit order. "commit" is the position in that list and the short hash. The last column is
"existing:" (a test that was already there), "NEW:" (a test written for this list, in a `*.bugs.test.ts` file) or "not unit-testable:" with the reason.

How the list was made, honestly: the first commits are very large feature commits whose messages name their review fixes in one line each.
Bugs were read from the commit messages and, where the message was not enough, from the diff of the code involved. Several hundred
smaller fixes inside the feature commits are not separate lines in any message and are not listed. "existing:" means a test for that scenario
was found by file name and content search; it was NOT proved by reverting the fix, except where this file says "verified by reverting".
Visual and layout fixes (rounds 3 to 16 of the mockup alignment are mostly these) are grouped, not itemised.

## Totals

- Bugs listed: 156
- Already covered by an existing test (found by search, not reverted): 107
- New tests written (rows marked NEW): 31, in 18 new test files (17 first, plus the rule code file), mostly fast-check property tests with a few example lines
- Not unit-testable: visual 7, other 11 (reason given per row)
- Bugs found still present: none. Every new test passed on current code.

## Verified by reverting

For each of these, the fix was reverted in the source, the new test file was run and failed, and the source was restored (git shows no change to production files):

1. id-number shape (glued/spaced numbers)
2. short ID last four/prefix
3. NRIC check letter
4. content-disposition non-Latin names
5. redirect base host rule
6. IPv6 /64 bucket
7. secureFromEnv COOKIE_SECURE=false
8. same-origin Origin fallback
9. escapeLike
10. clientIp signed address
11. partial reference name length
12. zod string max message
13. form summary: unshown messages
14. form summary: no repeats
15. NRIC label whole word
16. effective envelope status
17. safe-migrations gap check
18. totals check without subtotal
19. restore masked ID tokens
20. certificate event IP
21. certificate event folding
22. errorToForm leak
23. blank signature threshold
24. signature PNG header
25. rule code never takes a preset code

One new test (partial reference name length) did not fail on its first revert because random text rarely reached 93 Latin characters; a dedicated long-input property was added and then failed on revert as it should.

## Open

- Existing coverage is mapped by search, so a few "existing:" rows may be weaker than they look. The form-PDF choice answers and the certificate PDF word wrapping need a PDF text reader, which the repo does not have.
- No new database integration tests were written in this pass; the new tests are pure functions, chosen so the gate stays fast.

## The list

| # | bug, in one plain line | commit | test that pins it |
|---|---|---|---|
| 1 | A scoped client let code write to non-business models, nested writes and relation includes | 2 64e87d7b | existing: tests/integration/scoped-db.test.ts, tests/integration/scoped-coverage.test.ts |
| 2 | The audit log could be edited or deleted (it must only grow) | 2 64e87d7b | existing: tests/integration/scoped-db.test.ts |
| 3 | The password hash came back from user reads by default | 2 64e87d7b | existing: tests/integration/auth.test.ts |
| 4 | A password change did not sign out the other sessions; a forced password change was not checked on every request | 2 64e87d7b | existing: tests/integration/auth.test.ts |
| 5 | The session cookie was marked secure over plain http | 2 64e87d7b | NEW: src/lib/http/redirect-hosts.bugs.test.ts (secureFromEnv rule shared with HSTS) |
| 6 | The public site accepted server actions; the app could start against the Oakcloud database | 2 64e87d7b | existing: src/lib/db/assert-oakportal-db.test.ts, src/middleware.test.ts |
| 7 | Sign-in had no rate limit; reset links could be guessed repeatedly | 3 e58fb23c | existing: tests/integration/sign-in-lockout.test.ts, tests/integration/password-reset-limits.test.ts, tests/integration/rate-limit.test.ts |
| 8 | Job runs could overlap and stale runs were never swept | 3 e58fb23c | existing: tests/integration/advisory-lock.test.ts, tests/integration/run-job.test.ts |
| 9 | Dialog focus could leave the dialog (no focus trap) | 3 e58fb23c | not unit-testable: browser focus behaviour; covered by the e2e flows |
| 10 | Revealing an ID number did not need the contacts update permission | 4 313c3cd4 | existing: tests/integration/contacts-crud.test.ts |
| 11 | Short ID numbers were stored with readable parts | 4 313c3cd4 | NEW: src/lib/crypto/id-number/id-number.bugs.test.ts |
| 12 | A contact merge dropped officer, shareholder, charge and note links | 4 313c3cd4 | existing: tests/integration/contact-merge-links.test.ts |
| 13 | Very large numbers overflowed BigInt columns; duplicate unique values threw a raw database error | 4 313c3cd4 | existing: src/server/contacts/rethrow-unique-conflict.test.ts, src/lib/db/to-input-json.test.ts |
| 14 | ACRA text was mapped wrongly from Oakcloud's stored text | 4 313c3cd4 | existing: tests/integration/acra-communication-fixes.test.ts |
| 15 | The deadline engine ignored the calendar's weekend days | 6 c862c8be | existing: src/lib/deadlines/is-business-day.test.ts, src/lib/deadlines/next-business-day.test.ts |
| 16 | One failing rule stopped the whole daily deadline run | 6 c862c8be | existing: tests/integration/reconcile-deadlines.test.ts |
| 17 | The incorporation date carried a time of day | 6 c862c8be | existing: tests/migration/date-only.test.ts, src/lib/time/format-day-key.test.ts |
| 18 | Proof files were stored before being checked; the proof download route was open | 6 c862c8be | existing: tests/integration/deadline-proof-route.test.ts |
| 19 | The public upload read the whole body before checking its size | 7 3ce88d2b | existing: tests/integration/upload-route.test.ts, tests/integration/forms-public-upload.test.ts |
| 20 | Sending a document request twice sent it twice | 7 3ce88d2b | existing: tests/integration/requests-flow.test.ts |
| 21 | The signature picture was not checked as a real, size-capped PNG | 8 d3ebfcea | NEW: src/server/esigning/public/signature.bugs.test.ts |
| 22 | Signing access-code attempts were not atomic, so the lockout could be raced | 8 d3ebfcea | existing: tests/integration/esigning-flow.test.ts, tests/integration/esigning-core.test.ts |
| 23 | Forwarded IP headers were believed without TRUST_PROXY | 8 d3ebfcea | NEW: src/lib/http/client-ip.bugs.test.ts |
| 24 | A certificate could be made for an envelope that was not completed | 8 d3ebfcea | existing: tests/integration/esigning-public-routes.test.ts |
| 25 | NRIC/FIN numbers were sent to the AI unmasked | 9 f8acca32 | existing: src/lib/score/assert-no-sensitive-text.test.ts, src/server/intake/extraction/bizfile-field-drafts.test.ts |
| 26 | Personal form links and drafts could be used more than once | 9 f8acca32 | existing: tests/integration/forms-public-double-submit.test.ts, tests/integration/forms-public.test.ts |
| 27 | Earned fees were cancelled when a schedule changed | 10 803c2c86 | existing: tests/integration/billing-fixes.test.ts |
| 28 | Download links were used up by link prefetching | 10 803c2c86 | existing: src/lib/http/is-prefetch-request.test.ts |
| 29 | The vault detail page crashed when the processing record was missing | 10 803c2c86 | existing: tests/integration/vault-documents.test.ts |
| 30 | Connector secrets stayed in place when the destination changed | 11 4152b2cb | existing: src/server/connectors/assert-secret-reentered.test.ts |
| 31 | The connector test could be pointed at internal addresses | 11 4152b2cb | existing: tests/integration/connectors.test.ts |
| 32 | Backup pruning could delete manual backups; backups kept mail bodies and link tokens | 11 4152b2cb | existing: tests/integration/workspace-backups.test.ts |
| 33 | Removing a member left their agent tokens working | 11 4152b2cb | existing: tests/integration/review-p56-b.test.ts, tests/integration/mcp-route.test.ts |
| 34 | A signed copy had no vault processing record | 11 4152b2cb | existing: src/server/esigning/public/file-vault-copies.test.ts |
| 35 | Unfinished queue work was migrated as if live; reminders of migrated envelopes stayed on | 12 e4c8ebc1 | existing: tests/migration/migration-changes.test.ts |
| 36 | A mailed part of an agent document request had never been accepted by the approver | 13 9a0765ee | existing: tests/integration/intake-agent-appliers.test.ts |
| 37 | The database URL guard allowed PG* environment and host/port overrides | 13 9a0765ee | existing: src/lib/db/assert-oakportal-db.test.ts, tests/migration/source-url-guard.test.ts |
| 38 | Migrated soft-deleted rows lost their 30 days in the recycle bin; orphan rows were not skipped | 13 9a0765ee | existing: tests/migration/bin-and-parent-rules.test.ts |
| 39 | MCP: a batch of calls got past the refusal; the rate limit was not atomic | 13 9a0765ee | existing: tests/integration/mcp-route.test.ts, tests/integration/mcp-server.test.ts |
| 40 | sslmode=require dropped certificate verification | 14 85e66435 | existing: src/lib/db/check-query-params.test.ts |
| 41 | Choice answers were missing from form PDFs | 14 85e66435 | open: no PDF-text test found; needs a PDF text reader (none in the repo) |
| 42 | Recipients were not checked for contacts:read and an unchanged email | 14 85e66435 | existing: tests/integration/intake-agent-appliers.test.ts |
| 43 | A vault save or approve could overwrite a newer reading | 15 fcd53975 | existing: tests/integration/vault-extracted-save.test.ts, tests/integration/vault-financial-review.test.ts |
| 44 | The totals check flagged a receipt with no subtotal | 15 fcd53975 | NEW: src/server/vault/financial/financial-totals.bugs.test.ts |
| 45 | Generated-document edits were not sanitised and placeholders were not re-checked | 15 fcd53975 | existing: tests/integration/generated-document-edit.test.ts |
| 46 | Oakcloud backup entry names could escape the archive folder | 16 fcca55bc | existing: tests/migration/oakcloud-backup/traversal.test.ts |
| 47 | New envelopes failed validation; PDF reads failed under Next; services roster crashed; raw deadline keys; wrong mail greeting | 16 fcca55bc | existing: tests/integration/client-link-greeting.test.ts, tests/integration/services-roster.test.ts |
| 48 | Backup password attempts had no rate limit; scrypt parameters were not the stored ones | 16 fcca55bc | existing: tests/integration/backup-lock.test.ts |
| 49 | The build depended on Google Fonts (a font URL without a file extension broke next/font) | 17 476cf827 | not unit-testable: build-time; the build itself is the check |
| 50 | Duplicate CSS rules and unused files | 18 df3e4263 | not unit-testable: visual / cleanup |
| 51 | The search palette matched ID numbers | 20 b4944852 | existing: src/server/shell/palette-ranking.test.ts, tests/integration/contacts-crud.test.ts |
| 52 | NRIC/FIN pattern missed numbers glued to text or with spaces | 20 b4944852 | NEW: src/lib/crypto/id-number/id-number.bugs.test.ts |
| 53 | Agent write fields were pre-accepted in intake | 20 b4944852 | existing: tests/integration/intake-agent-appliers.test.ts |
| 54 | Reminders were not rate limited or audited together; the reset link had no per-link and per-IP limit | 20 b4944852 | existing: tests/integration/password-reset-limits.test.ts, tests/integration/esigning-remind-signers.test.ts |
| 55 | The billing selection survived a filter change | 20 b4944852 | existing: src/lib/sort/prune-selection.test.ts |
| 56 | Company audit kind filters were not ANDed with the company scope | 22 9de0bd07 | existing: tests/integration/audit-history-kinds.test.ts |
| 57 | Intake accept-and-apply could leave half-applied work; document requests were sent more than once per proposal | 22 9de0bd07 | existing: tests/integration/intake-accept-and-apply.test.ts |
| 58 | Reminder throttles counted mail that was never delivered | 22 9de0bd07 | existing: tests/integration/esigning-remind-signers.test.ts |
| 59 | A dropped e-signing PDF stayed in memory after sign-out | 22 9de0bd07 | not unit-testable: browser memory |
| 60 | The task title was built from client-sent text instead of the checked pipeline and company | 24 eed26963 | existing: tests/integration/stage-fixes.test.ts |
| 61 | A void reason was stored as an empty string; an unknown backup frequency was accepted | 24 eed26963 | existing: src/app/(staff)/setup/backup/_lib/read-schedule-frequency.test.ts |
| 62 | Unlocking a signer was not idempotent and could race a re-lock | 24 eed26963 | existing: tests/integration/esigning-unlock-recipient.test.ts |
| 63 | Escape closed every open overlay instead of only the top one | 24 eed26963 | not unit-testable here: needs a browser focus model; no test found |
| 64 | Blank PDF previews: the viewer used a worker that failed; a missing file did not return 404 | 25 0913e7bb | existing: tests/integration/vault-documents.test.ts |
| 65 | A stale vault Extracted save overwrote a newer reading | 26 639e1d8e | existing: tests/integration/vault-extracted-save.test.ts |
| 66 | A financial reading was created on a BizFile; BizFile upload used the AI connector before the permission check | 26 639e1d8e | existing: tests/integration/vault-financial-upload.test.ts |
| 67 | The form link pixel counted every request and stored IP addresses | 28 9673d722 | existing: tests/integration/forms-views.test.ts |
| 68 | Padded public form ids were accepted with their own view limits | 30 07fd79a1 | existing: tests/integration/forms-views-fixes.test.ts |
| 69 | Stage claims could create a service or send a form twice; approvals could complete outside the guarded decision | 30 07fd79a1 | existing: tests/integration/stage-hooks-fixes.test.ts, tests/integration/stage-types-approval-service.test.ts |
| 70 | HSTS and secure cookies followed different rules | 30 07fd79a1 | NEW: src/lib/http/redirect-hosts.bugs.test.ts |
| 71 | IPv6 visitors had one rate-limit bucket per address; embeds and prefetches were counted as views | 30 07fd79a1 | NEW: src/lib/http/redirect-hosts.bugs.test.ts (IPv6); src/lib/http/is-cross-site-embed.test.ts |
| 72 | The Oakcloud import upload was refused on a plain-HTTP LAN address | 31 e6b58007 | NEW: src/server/migration-import/upload/is-same-origin-request.bugs.test.ts |
| 73 | Server-action redirects went to port 3000 | 31 e6b58007 | not unit-testable: needs the real server.mjs launch |
| 74 | Upload form spacing lost to the shared stack gap | 32 479c43a9 | not unit-testable: visual |
| 75 | Signed-out redirects went to localhost instead of the visitor's host | 33 5dbbabc2 | NEW: src/lib/http/redirect-hosts.bugs.test.ts |
| 76 | The copy-link button failed on plain HTTP | 33 5dbbabc2 | existing: src/lib/browser/copy-text.test.ts |
| 77 | Files held by an import entry were offered again under "use a file already on the server" | 33 5dbbabc2 | existing: tests/integration/oakcloud-import-delete.test.ts |
| 78 | An older Oakcloud backup was refused when a migration was missing | 34 0fcdaaab | existing: tests/migration/older-oakcloud-import.test.ts |
| 79 | Import: links to users not carried over skipped the whole row; self-referencing links broke the copy order | 36 4fd65778 | existing: tests/migration/real-import-fixes.test.ts |
| 80 | Import: JSON columns kept ID numbers; renamed columns were not mapped; the importer was not made Admin | 36 4fd65778 | existing: tests/migration/scrub-sensitive-json.test.ts, tests/integration/oakcloud-import-grant-admin.test.ts |
| 81 | A redirect used an untrusted base | 36 4fd65778 | NEW: src/lib/http/redirect-hosts.bugs.test.ts |
| 82 | ID numbers showed in full on forms, vault, audit log, MCP and intake | 37 27c4f376 | existing: tests/integration/id-number-display.test.ts |
| 83 | The workspace switcher refused UUID ids | 37 27c4f376 | existing: tests/integration/switch-workspace-uuid.test.ts |
| 84 | Re-runs of an import cleared late links; the purge override was not limited to Oakcloud tenant ids | 37 27c4f376 | existing: tests/migration/purge-guards.test.ts |
| 85 | A loopback bind was offered as a redirect host once APP_URL was set | 37 27c4f376 | NEW: src/lib/http/redirect-hosts.bugs.test.ts |
| 86 | A backup failed when a stored file was missing on disk | 39 b956e217 | existing: tests/integration/workspace-restore-safety.test.ts |
| 87 | Masked ID tokens were written over the stored value on edit; passports under ID keys were not masked | 39 b956e217 | NEW: src/server/vault/financial/financial-totals.bugs.test.ts (restore masked tokens); src/lib/crypto/id-number/id-number.bugs.test.ts (ID keys) |
| 88 | A partial "Save draft" published the partial | 39 b956e217 | existing: tests/integration/save-drafts.test.ts |
| 89 | Restore replaced credentials with their old live state | 39 b956e217 | existing: tests/integration/workspace-restore-safety.test.ts |
| 90 | Saving a profile signature failed when the font load rejected | 40 3cb30996 | not unit-testable: browser font loading |
| 91 | Light red and blue failed AA contrast | 40 3cb30996 | not unit-testable: visual (colour contrast) |
| 92 | Typed signature saved before its font loaded | 41 fff05d96 | not unit-testable: browser font loading |
| 93 | The search palette ranked other matches above own-name matches and showed stale answers | 41 fff05d96 | existing: src/server/shell/palette-ranking.test.ts, src/components/ui/is-search-stale.test.ts |
| 94 | Menus ran off the screen; focus ring missing; PDF preview rendered all pages at once | 41 fff05d96 | not unit-testable: visual / browser layout |
| 95 | Saving a catalog variant wiped its scope of work; archiving an in-use scope was allowed | 43 c9fe2e66 | existing: tests/integration/catalog-scope-partial.test.ts |
| 96 | A signer got two "Link sent" lines on the certificate | 43 c9fe2e66 | existing: src/server/esigning/public/certificate-event-label.test.ts |
| 97 | LINK_RESENT was recorded when no mail went out | 44 c91efdb3 | existing: tests/integration/esigning-link-resent.test.ts |
| 98 | A typed % or _ in a search acted as a wildcard | 44 c91efdb3 | NEW: src/lib/db/escape-like.bugs.test.ts; tests/integration/search-escaping.test.ts |
| 99 | New partial names failed on a taken name instead of taking -2, -3 | 44 c91efdb3 | existing: tests/integration/partial-from-name.test.ts |
| 100 | Expired envelopes read Sent for staff until the job ran | 44 c91efdb3 | NEW: src/server/esigning/effective-envelope-status.bugs.test.ts |
| 101 | Staff link actions were allowed after expiry | 45 248711c8 | existing: tests/integration/esigning-link-resent.test.ts |
| 102 | The certificate printed staff actions without the signer and with the staff IP | 45 248711c8 | NEW: src/server/esigning/public/certificate-events.bugs.test.ts |
| 103 | Partial reference names could pass the 100 character limit | 45 248711c8 | NEW: src/server/templates/partial-reference-name.bugs.test.ts |
| 104 | The certificate showed old resend rows without a delivery method; corrections did not fold | 46 15b2b65d | NEW: src/server/esigning/public/certificate-events.bugs.test.ts |
| 105 | Changing a contact's type kept an ID number that no longer applies | 48 d92c20ad | existing: tests/integration/contacts-update-type-change.test.ts |
| 106 | Staff envelope events did not record the acting user | 48 d92c20ad | existing: tests/integration/write-audit-ip-scope.test.ts |
| 107 | The certificate printed staff and system IP addresses; clientIp believed client-sent addresses | 49 879e039b | NEW: src/server/esigning/public/certificate-events.bugs.test.ts; src/lib/http/client-ip.bugs.test.ts |
| 108 | Dialog error messages were hidden below 1280px by a global rule | 49 879e039b | not unit-testable: CSS layout |
| 109 | A contact's UEN stayed when it became an individual; the audit missed a cleared ID number | 49 879e039b | existing: tests/integration/contacts-update-type-change.test.ts |
| 110 | The contacts audit flagged a cleared ID number when none existed | 50 ad08a5e2 | existing: tests/integration/contacts-update-type-change.test.ts |
| 111 | The certificate PDF did not wrap at word boundaries | 50 ad08a5e2 | open: needs a PDF text reader to assert wrapping |
| 112 | Validation messages were technical zod text | 51 d34c80e5 | existing: src/lib/validation/plain-issue-message.test.ts |
| 113 | The DOM-inserted "fields need attention" node looped forever inside nested panels | 52 8371e32f | not unit-testable: removed code; the React summary is covered by src/app/(staff)/_shared/FormSummary.test.tsx |
| 114 | Public form: stored ID answers did not count as answered; a failed submit kept wrong answers in the draft | 52 8371e32f | existing: src/server/forms/public/merge-stored-id-answers.test.ts, tests/integration/forms-public-fixes.test.ts |
| 115 | Exclusive bounds read "at least/at most"; a typed record key was echoed in a message | 52 8371e32f | NEW: src/lib/validation/plain-issue-message.bugs.test.ts |
| 116 | The same error was shown twice (summary and field) | 53 89f9b79d | NEW: src/app/(staff)/_shared/form-summary-lines.bugs.test.ts |
| 117 | A wrong ID in a public form kept the stored one; Save draft or Upload after a failure lost valid answers | 53 89f9b79d | existing: tests/integration/forms-public-failed-submit-keeps-draft-file.test.ts, tests/integration/forms-public-fixes.test.ts |
| 118 | Shareholder, officer and contact inputs had no length limits | 53 89f9b79d | existing: tests/integration/validation-gaps.test.ts |
| 119 | A rejected file discarded the session's answers on Save draft, Upload or Submit | 54 13d7a8ac | existing: tests/integration/forms-public-bad-file.test.ts |
| 120 | Typed choice answers were kept even when not an option | 54 13d7a8ac | existing: src/server/forms/public/page-field-errors.test.ts |
| 121 | Switching a contact to individual kept the company name | 55 51bd6856 | existing: tests/integration/contacts-update-type-change.test.ts |
| 122 | A backup from an earlier version could not be restored; the safe list could drift | 56 9f953280 | NEW: src/lib/backup/restore/safe-migrations.bugs.test.ts |
| 123 | Restore re-activated revoked tokens and cancelled links | 56 9f953280 | existing: tests/integration/workspace-restore-older.test.ts, tests/integration/workspace-restore-safety.test.ts |
| 124 | Non-Latin file names broke the download header | 57 162ce5ce | NEW: src/lib/http/content-disposition.bugs.test.ts |
| 125 | Blank signatures were accepted | 57 162ce5ce | NEW: src/server/esigning/public/signature.bugs.test.ts |
| 126 | A mail failure after signing errored the signer and stalled the next signer | 57 162ce5ce | existing: tests/integration/esigning-mail-outside-tx.test.ts |
| 127 | Forms clean-up removed StoredFile rows of files it kept | 57 162ce5ce | existing: src/lib/jobs/jobs/forms-cleanup.test.ts |
| 128 | validate-env imported node:fs and broke the edge build | 58 3c244a4a | not unit-testable: build-time; guarded by npm run build (check:build) |
| 129 | Year-end changes dropped past periods; worked-on deadlines were cancelled; archived companies were not skipped | 59 86804eb5 | existing: tests/integration/deadline-periods-fye-change.test.ts, tests/integration/archive-company-stops-work.test.ts |
| 130 | Billing: cancelled rows never reopened; paused services kept prepaid rows; archived companies were billed | 59 86804eb5 | existing: tests/integration/billing-postpaid-reopen.test.ts, tests/integration/billing-regenerate.test.ts |
| 131 | Archiving left open requests and services running; restoring did not resume them | 59 86804eb5 | existing: tests/integration/archive-company-stops-work.test.ts |
| 132 | A failed send left an orphan envelope; mail was sent inside a transaction | 59 86804eb5 | existing: tests/integration/esigning-mail-outside-tx.test.ts |
| 133 | The certificate was shown to staff-only users; completed envelopes showed Expired | 59 86804eb5 | NEW: src/server/esigning/effective-envelope-status.bugs.test.ts |
| 134 | Intake applied values that had changed since the proposal | 59 86804eb5 | existing: tests/integration/intake-stale-apply.test.ts |
| 135 | The NRIC/FIN check letter was not enforced | 59 86804eb5 | NEW: src/lib/crypto/id-number/id-number.bugs.test.ts |
| 136 | Sign-in lockout was not cleared on success or reset; the per-account limit was not atomic | 59 86804eb5 | existing: tests/integration/sign-in-lockout.test.ts |
| 137 | Forms allowed several files per question and a non-idempotent submit | 59 86804eb5 | existing: tests/integration/forms-public-double-submit.test.ts |
| 138 | A transaction opened a second connection; backup was not one snapshot | 59 86804eb5 | existing: tests/integration/scoped-tx-pool.test.ts, tests/integration/backup-snapshot.test.ts |
| 139 | Lists loaded 500 rows and cut the rest | 59 86804eb5 | existing: tests/integration/list-paging-and-pickers.test.ts |
| 140 | A bare "IC" in a label made a question an ID-number field | 60 f9297639 | NEW: src/server/forms/is-nric-fin-label.bugs.test.ts |
| 141 | A young company's year-end change dropped its unconfirmed first period | 60 f9297639 | existing: tests/integration/deadline-periods-first-period.test.ts |
| 142 | The public form reloaded on Back before a submit started | 60 f9297639 | existing: tests/integration/forms-public-double-submit.test.ts |
| 143 | Unexpected errors showed raw text in forms | 61 f7a9bc99 | NEW: src/lib/error-to-form.bugs.test.ts |
| 144 | Rule codes could take a preset code | 61 f7a9bc99 | NEW: src/app/(staff)/setup/rules/_lib/choose-rule-code.bugs.test.ts |
| 145 | Task board showed several pipelines mixed; pickers cut at 500 rows | 61 f7a9bc99 | existing: tests/integration/task-board-pipelines.test.ts, tests/integration/picker-lists-uncapped.test.ts |
| 146 | Company picker: Enter picked a stale match | 62 3f091b3a | existing: src/app/(staff)/_shared/company-picker-key-action.test.ts |
| 147 | Signed PDFs printed "?" for Chinese and Tamil names; bold text lost non-Latin glyphs | 63 8113d8a5 | existing: src/lib/pdf-fonts/pdf-fonts.test.ts, src/lib/pdf-fonts/pdf-fonts-bold.test.ts |
| 148 | Struck-off, dissolved or converted companies kept services and requests running | 63 8113d8a5 | existing: tests/integration/terminal-company-status-stops-work.test.ts |
| 149 | Partly sent requests could not be resent to the missed people | 63 8113d8a5 | existing: tests/integration/resend-failed-recipients.test.ts |
| 150 | The global sign-in limit was not atomic | 63 8113d8a5 | existing: tests/integration/sign-in-global-limit.test.ts |
| 151 | Concurrent vault status clicks doubled up; saving a reading did not move a filed document back | 64 29fa700c | existing: tests/integration/vault-move-back-to-review.test.ts, tests/integration/vault-status-agree.test.ts |
| 152 | The NRIC check letter applied to passport-only or generic ID labels | 64 29fa700c | NEW: src/server/forms/is-nric-fin-label.bugs.test.ts |
| 153 | Back-to-live did not check services:update up front for BizFile intake | 64 29fa700c | existing: tests/integration/intake-resume-precheck.test.ts |
| 154 | The Relationships card was unreadable as one long list | 65 c441b868 | not unit-testable: UI layout (feature polish) |
| 155 | Relationships card hover band clipped at the text | 66 1bc4968e | not unit-testable: visual |
| 156 | Redirects ignored a second address (APP_EXTRA_ORIGINS) and sent people to APP_URL | 67 a768dfb8 | NEW: src/lib/http/redirect-hosts.bugs.test.ts; src/lib/http/extra-origins.test.ts |
