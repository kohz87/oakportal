# Bugs fixed in commits 68 to 123 of main, and the tests that pin them

This file lists every bug fix found in the non-merge commits 68 to 123 of `git log main --no-merges --reverse` (56 commits), what pins each one, and what is still open. It is part of the "turn every bug we fixed into a test" work. A bug is behaviour that was wrong and was corrected; features and wording choices are not listed.

How to read the table: the last column is either a test that already existed (added with the fix, still present, and named after the scenario), a **new** test file added in this pass (a fast-check property or a regression test; the older example test is listed after "also"), "not unit-testable" with the reason, or OPEN (nothing pins it yet).

## Totals

- Bugs found: 152
- Already covered by an existing test: 118
- New tests written in this pass: 25 bugs, in 10 new test files (listed below)
- Not unit-testable: 6
- Open, no test yet: 3
- Bugs found still present in the code: 0 (every new test passed on current code)

How "already covered" was judged: the test was added in the fix commit or later, still exists, and its name matches the scenario. It was not reverted one by one. Six of them were checked by reverting the fix (listed below); all six failed as they should.

## Table

| # | Bug | Commit | Test that pins it |
|---|---|---|---|
| 1 | Score connection token did not follow the tool switches, so Reload in Score missed a newly switched-on tool | d699bf96 (73) | tests/integration/mcp-score-follows-switches.test.ts |
| 2 | ID number reveal was accepted without a reason of 5 to 200 characters | 7667b09e (74) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/lib/validation/reveal-reason-schema.test.ts) |
| 3 | A reply that arrived after Cancel on a reveal still showed the ID number | 7667b09e (74) | src/app/(staff)/_shared/should-apply-reveal.test.ts |
| 4 | An envelope was left behind when the first document was refused or the wizard was cancelled | 9860a332 (75) | tests/integration/esigning-discard-draft.test.ts ; src/app/(staff)/documents/esigning/new/actions/discard-fresh-draft.test.ts |
| 5 | A discarded draft envelope could still be sent, and a user without update permission could create a draft | 9860a332 (75) | tests/integration/esigning-discard-draft.test.ts |
| 6 | Send was enabled on a draft with no document or no signer | 9860a332 (75) | src/server/esigning/find-send-problems.test.ts |
| 7 | Deadline tiles (Overdue, To be confirmed, Pending filing) did not equal the lists they open, and a row could show two statuses | 6c5344ac (76) | tests/integration/deadline-tiles-agree.test.ts ; src/app/(staff)/deadlines/_lib/deadline-status-view.test.ts ; src/lib/deadlines/deadline-needs-check.test.ts |
| 8 | Home headline did not count every item that needs a fix | 6c5344ac (76) | src/server/home/need-fix-total.test.ts |
| 9 | Vault files with no processing record were not counted and not shown as Pending review everywhere | 6c5344ac (76) | tests/integration/vault-status-agree.test.ts |
| 10 | The signing links card disagreed with the signer state | 6c5344ac (76) | src/app/(staff)/documents/esigning/[id]/_lib/signing-link-row-state.test.ts |
| 11 | Agreements worded the effective date in two ways | 6c5344ac (76) | src/app/(staff)/money/agreements/_lib/agreement-effective-text.test.ts |
| 12 | Undo of a company stage change overwrote a newer change | dbfb8e78 (77) | tests/integration/company-stage-conflict.test.ts |
| 13 | A task could be cancelled without a reason, and a cancelled task could not be reopened | dbfb8e78 (77) | tests/integration/task-cancel-reopen.test.ts ; src/server/tasks/task-transitions.test.ts |
| 14 | Completing a stage gave no warning about unticked items | dbfb8e78 (77) | src/app/(staff)/tasks/[id]/_lib/unticked-labels.test.ts |
| 15 | A pipeline could be published with no stages | dbfb8e78 (77) | src/app/(staff)/pipelines/_components/PublishVersionButton.test.tsx |
| 16 | Editing a company silently cleared the financial year end (and its deadlines) after any error | 3959718e (78) | src/app/(staff)/companies/_lib/read-fye-input.test.ts ; tests/integration/forms-keep-year-end.test.ts |
| 17 | After a failed save the form lost what the person had typed | 3959718e (78) | src/app/(staff)/_shared/use-kept-form.test.tsx |
| 18 | A shareholder percentage outside 0 to 100 was accepted | 3959718e (78) | src/server/companies/shareholder-percentage.test.ts |
| 19 | A form could be submitted twice | 3959718e (78) | src/app/(staff)/_shared/claim-submit.test.ts |
| 20 | A blank template produced an empty PDF instead of being refused | cf91f832 (79) | **new:** src/lib/templates/templates.regressions.test.ts (also: src/lib/templates/is-blank-html.test.ts, tests/integration/generation-template-content.test.ts) |
| 21 | Broken images were printed in generated drafts | cf91f832 (79) | src/lib/templates/render-template-html.test.ts |
| 22 | Opening a generated document or its Word file changed its Updated time | cf91f832 (79) | tests/integration/generated-document-no-writes.test.ts |
| 23 | A document could be unlocked while it was out for signing | cf91f832 (79) | tests/integration/generated-document-no-writes.test.ts |
| 24 | The billing run created a second row for a period beside an existing one (duplicate charges) | a0d66f6a (80) | src/server/billing/generate/adopt-legacy-occurrences.test.ts ; tests/integration/billing-legacy-duplicates.test.ts ; tests/integration/billing-engine.test.ts |
| 25 | The repair of duplicate charges could cancel billed or waived rows or groups that differ | a0d66f6a (80) | **new:** src/server/billing/billing.regressions.test.ts (also: src/server/billing/generate/plan-duplicate-resolution.test.ts) |
| 26 | The billing banner did not count duplicates, and the overview counted rows that were not open | a0d66f6a (80) | src/server/billing/list/count-open-occurrences.test.ts |
| 27 | The list, company tab and CSV used different status wording | a0d66f6a (80) | src/server/billing/timing/occurrence-status-label.test.ts ; src/server/billing/csv/build-billing-csv.test.ts |
| 28 | Saving an Oakcloud Word template in Setup overwrote it with an empty document | e19828d5 (82) | tests/integration/templates.test.ts |
| 29 | The cancel-task confirm did not work inside the drawer More menu | e19828d5 (82) | src/app/(staff)/_shared/ConfirmActionButton.test.tsx |
| 30 | Terminate and complete-stage lost the typed text after a refusal | e19828d5 (82) | src/app/(staff)/tasks/[id]/_components/CompleteStageNotes.test.tsx ; src/app/(staff)/_shared/forms-use-kept-form.test.ts |
| 31 | The billing repair marked its report done before every commit had succeeded | e19828d5 (82) | tests/integration/billing-legacy-duplicates.test.ts ; tests/scripts/parse-repair-args.test.ts |
| 32 | A financial year end could be cleared without a reason | 356eafe1 (83) | src/app/(staff)/companies/_lib/read-fye-clear-reason.test.ts ; tests/integration/company-clear-year-end.test.ts |
| 33 | The company badge claimed ACRA status without a matching ACRA record | 356eafe1 (83) | src/app/(staff)/companies/[id]/_components/company-verification-text.test.ts |
| 34 | The header company picker searched only some companies and changed scope without a pick | 356eafe1 (83) | tests/integration/company-picker.test.ts ; src/components/shell/company-scope-cookie.test.ts |
| 35 | Ask Score lost a question when the send failed | 4a7d631b (84) | tests/integration/ask-score-retry.test.ts |
| 36 | Questions left "sending" by a restart looked pending for ever; the window polled with nothing to wait for | 4a7d631b (84) | **new:** src/server/tasks/tasks.regressions.test.ts (also: src/lib/score/ask-score-send-failed.test.ts, src/components/shell/ask-score/ask-score-poll-delay.test.ts) |
| 37 | Stacked dialogs left the left menu inert | 4a7d631b (84) | src/components/ui/hold-inert.test.ts |
| 38 | Sign-in did not return to the last workspace | 4a7d631b (84) | tests/integration/sign-in-last-workspace.test.ts |
| 39 | "Keep me signed in" did not last 14 days | 4a7d631b (84) | **new:** src/server/tasks/tasks.regressions.test.ts (also: src/lib/auth/session-ttl-for.test.ts) |
| 40 | A deleted e-signing field could not be undone from the current wizard state | e00ddef7 (85) | src/app/(staff)/documents/esigning/new/_lib/restore-deleted-field.test.ts |
| 41 | E-signing thumbnails and long names made the page scroll sideways; small fields were not movable on touch | e00ddef7 (85) | not unit-testable: visual and touch layout; checked in a browser |
| 42 | The Oakcloud import did not copy template Word files, and workspace backups left them out | 0c97c98a (86) | tests/integration/oakcloud-template-files-restore.test.ts ; tests/integration/workspace-backup-template-files.test.ts |
| 43 | A partly written template file was left behind | 0c97c98a (86) | src/lib/storage/local-disk-provider-put-new.test.ts |
| 44 | Current shareholdings could total over 100 per cent | 6d931a19 (87) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/lib/companies/shareholding-total-message.test.ts, tests/integration/shareholder-total.test.ts) |
| 45 | Similar contact names (case, punctuation, Pte Ltd, (ACRA)) were not seen as the same | 6d931a19 (87) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/lib/contacts/name-match-key.test.ts, tests/integration/contacts-similar-names.test.ts) |
| 46 | A task could be created with no title or no company choice (the title part was reversed on 11 Dec 2026, decision 7: an empty title is now filled in on the server) | 6d931a19 (87) | src/app/(staff)/tasks/actions/new-task-errors.test.ts |
| 47 | A single or multiple choice question could have fewer than two different choices | 6d931a19 (87) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/server/forms/choice-count-message.test.ts) |
| 48 | A date range with the end before the start was accepted | 6d931a19 (87) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/lib/validation/date-range-message.test.ts, src/server/billing/date-rules.test.ts) |
| 49 | A date far in the future gave no warning | 6d931a19 (87) | src/lib/validation/far-future-date-message.test.ts |
| 50 | Defer could move a date back to today or earlier | 6d931a19 (87) | **new:** src/server/billing/billing.regressions.test.ts (also: src/server/billing/date-rules.test.ts) |
| 51 | An SSIC code that was not five digits was accepted or imported | 6d931a19 (87) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/lib/companies/ssic-or-null.test.ts) |
| 52 | The import page failed on an import record with no run notes | d1add770 (88) | src/server/migration-import/record/import-gate.test.ts |
| 53 | Ordinary reconciles and the daily job attached variant rules to services that had none | 377bd32b (89) | tests/integration/deadline-regeneration.test.ts |
| 54 | Imported deadlines without a service were duplicated beside the planned filing | 377bd32b (89) | src/server/client-services/exclude-matched-from-plan.test.ts ; tests/integration/deadline-regeneration.test.ts |
| 55 | New past-due deadline rows were not flagged to be confirmed | 377bd32b (89) | tests/integration/deadline-regeneration.test.ts |
| 56 | Ask Score covered page content on narrow screens and hid the last row | e61f3924 (90) | not unit-testable: visual layout (state helpers are tested in ask-score-covers-page.test.ts) |
| 57 | Ctrl J opened Ask Score under a dialog, and typed text was lost on minimise | e61f3924 (90) | src/components/shell/ask-score/ask-score-blocked-by-dialog.test.ts ; src/components/shell/ask-score/ask-score-window-state.test.ts |
| 58 | The page layout shifted when the scrollbar appeared | 16617b00 (92) | not unit-testable: visual: scroll gutter |
| 59 | Links opened the wrong deadline, letter, envelope or batch | 16617b00 (92) | src/lib/links/deep-links.test.ts |
| 60 | Pages had no title, or showed record names the person could not read | 16617b00 (92) | src/app/page-titles.test.ts ; src/app/(staff)/_shared/page-title.test.ts |
| 61 | Ticked rows stayed ticked after a page, sort or filter change, so a bulk action could reach rows not on screen | 97317151 (93) | **new:** src/lib/sort/sort.regressions.test.ts (also: src/lib/sort/prune-selection.test.ts, src/components/ui/DataTable.test.tsx) |
| 62 | Sorting was case-sensitive and put "Unit 10" before "Unit 2" | 97317151 (93) | **new:** src/lib/sort/sort.regressions.test.ts (also: src/lib/sort/compare-values.test.ts) |
| 63 | Long names made tables scroll sideways | 97317151 (93) | not unit-testable: visual: overflow (cell-title.test.ts and columns-to-hide.test.ts cover the helpers) |
| 64 | Closing a dialog with something typed lost it without asking | 17f3519f (94) | src/components/ui/Dialog.test.tsx ; src/components/ui/counts-as-typed.test.ts |
| 65 | The page behind a dialog scrolled | 17f3519f (94) | src/components/ui/lock-page-scroll.test.ts |
| 66 | A failed save dropped the discard protection | 17f3519f (94) | src/components/ui/mark-dialog-dirty.test.ts |
| 67 | Search results shown as current while the box held newer text | 808eda1b (95) | **new:** src/server/tasks/tasks.regressions.test.ts (also: src/components/ui/is-search-stale.test.ts) |
| 68 | Live search undid a tab click or Back | 808eda1b (95) | src/components/ui/reconcile-live-search.test.ts |
| 69 | Tab and tile counts ignored the search | 808eda1b (95) | tests/integration/esigning-list-search-counts.test.ts ; tests/integration/vault-counts-follow-search.test.ts |
| 70 | A date box read month first, or a typo cleared the date | ce719b19 (96) | **new:** src/lib/time/time-and-date.regressions.test.ts (also: src/lib/time/parse-date-input.test.ts, src/components/ui/DateInput.test.tsx) |
| 71 | Raw codes (such as SINGLE_CHOICE) appeared in the screens | ce719b19 (96) | tests/no-raw-codes-in-ui.test.ts ; src/lib/labels/humanize-enum.test.ts |
| 72 | Dates were shown in more than one format | ce719b19 (96) | src/app/(staff)/companies/[id]/_components/format-audit-when.test.ts |
| 73 | Resume returned a paused or waiting task to the wrong status | ba8d6f3a (98) | **new:** src/server/tasks/tasks.regressions.test.ts (also: src/server/tasks/resume-target-status.test.ts, tests/integration/task-resume-sort.test.ts) |
| 74 | "Due this week" and "All" included closed tasks | ba8d6f3a (98) | src/server/tasks/build-task-where.test.ts |
| 75 | The deadline calendar did not page by month or mark today | ba8d6f3a (98) | src/app/(staff)/deadlines/_lib/shift-month.test.ts ; src/app/(staff)/deadlines/_components/DeadlineCalendarView.test.tsx |
| 76 | A service could be ended with no end date | ba8d6f3a (98) | tests/integration/service-deadline-setup.test.ts |
| 77 | The Generate wizard could produce empty drafts | e6813d81 (99) | tests/integration/save-drafts.test.ts |
| 78 | Forms could share a name, and a form had a public link before it was published | e6813d81 (99) | tests/integration/forms-names-settings-responses.test.ts |
| 79 | The completion figure of a form was not believable | e6813d81 (99) | src/server/forms/completion-percent.test.ts |
| 80 | Repeating answers, dates and attachment names were unreadable in responses and the PDF | e6813d81 (99) | src/server/forms/response-answer-text.test.ts ; src/server/forms/attachment-names.test.ts |
| 81 | Split showed for single-page PDFs and did not match the server | 23516eef (100) | src/app/(staff)/documents/vault/[id]/_lib/viewer-pages.test.ts |
| 82 | The e-signing list range read wrongly (for example "51-64 of 64") | 23516eef (100) | src/app/(staff)/documents/esigning/_lib/read-envelope-list-params.test.ts |
| 83 | Code-named files showed as a machine code in lists and pickers | 23516eef (100) | **new:** src/lib/labels/labels.regressions.test.ts (also: src/lib/labels/readable-file-name.test.ts, src/lib/labels/is-code-file-name.test.ts) |
| 84 | A CC email with an error gave no message at the field | 23516eef (100) | src/app/(staff)/documents/esigning/new/_lib/cc-email-problem.test.ts |
| 85 | Mark as billed acted on lines that were not listed | 8142179f (101) | src/app/(staff)/money/billing/_lib/billing-bulk-rows.test.ts |
| 86 | The new-agreement page offered templates that are not engagement letters | 8142179f (101) | src/server/agreements/engagement-templates.test.ts |
| 87 | Chart of accounts allowed duplicate codes across the chart | 8142179f (101) | tests/integration/money-coa.test.ts |
| 88 | Exchange rates did not show how fresh they were or the latest per currency | 8142179f (101) | src/server/fx/rate-staleness.test.ts ; src/server/fx/latest-rate-per-currency.test.ts |
| 89 | Editing a contact email or phone was not one conflict-safe transaction | 79300b38 (102) | tests/integration/contacts-communication-phase2.test.ts |
| 90 | Role links were case-sensitive | 79300b38 (102) | src/app/(staff)/companies/[id]/_components/group-contact-links.test.ts |
| 91 | Phones showed in several formats | 79300b38 (102) | src/lib/contacts/format-phone.test.ts |
| 92 | Word template previews were not refused | 6ec10e47 (104) | tests/integration/templates.test.ts |
| 93 | The duplicate-charges row was dropped from the Home list | 6ec10e47 (104) | src/server/home/pick-need-a-fix-rows.test.ts |
| 94 | SCORE_PUBLIC_URL accepted a loopback address | 6ec10e47 (104) | src/lib/score/score-link-url.test.ts |
| 95 | Top search found text that is an ID number, or showed unmasked titles | 6ec10e47 (104) | tests/integration/search-palette-documents.test.ts |
| 96 | Restore notes named workspaces to people who cannot switch to them | 6ec10e47 (104) | OPEN, none found: no test pins the permission check on workspace names in restore notes |
| 97 | Downloads rebuilt over an imported Word file that had not been edited | c5558dc4 (105) | tests/integration/generated-document-imported-word.test.ts |
| 98 | Paused tasks could be completed or ticked | 9f848059 (107) | tests/integration/stage-fixes.test.ts ; src/server/tasks/task-transitions.test.ts |
| 99 | Services sorted only within the page, not across every page | 9f848059 (107) | tests/integration/services-sorted-pages.test.ts |
| 100 | A task could be created with no company unless marked Internal | 9f848059 (107) | tests/integration/task-company-required.test.ts |
| 101 | Defer accepted a date on or before the line's own date | 9f848059 (107) | tests/integration/billing-engine.test.ts |
| 102 | Form responses showed stored choice codes instead of the form's wording | 9f848059 (107) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/server/forms/match-choice.test.ts) |
| 103 | Change-password errors showed under the wrong box and did not clear | 9f848059 (107) | src/app/(auth)/change-password/visible-password-errors.test.ts |
| 104 | The AI review said it was on with no connector | 9f848059 (107) | src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseAiCard.test.tsx |
| 105 | The audit list sorted on stored values, not the words shown | 9f848059 (107) | src/server/audit-log/audit-order-by.test.ts |
| 106 | Invite user started with a role already chosen | ee6f1333 (108) | src/app/(staff)/setup/users/_components/InviteUserForm.test.tsx |
| 107 | A failed sign-in was counted in only one workspace | ee6f1333 (108) | tests/integration/auth.test.ts |
| 108 | Vault names showed an ID number unmasked when sorting or in pickers | ee6f1333 (108) | src/server/vault/vault-file-sort-name.test.ts |
| 109 | Stages were not numbered from 1 everywhere | 76d06d39 (109) | OPEN, none: the number is written in the JSX of the stage list; no test reads it |
| 110 | The Generate Document stage accepted missing, archived or other-company documents | 76d06d39 (109) | tests/integration/task-generated-document-outcome.test.ts |
| 111 | The board placed tasks by stage id instead of stage name and had no column per stage | 76d06d39 (109) | src/app/(staff)/tasks/_lib/group-tasks-for-board.test.ts ; tests/integration/list-board-stages.test.ts |
| 112 | Next deadline on Services did not read the linked deadlines | 76d06d39 (109) | tests/integration/services-next-deadline-linked.test.ts |
| 113 | The server accepted time answers only in one form, not "2.30 p.m." or "1400 hrs" | 9c8252eb (110) | **new:** src/lib/time/time-and-date.regressions.test.ts (also: src/lib/time/parse-time-input.test.ts, src/app/(staff)/documents/generate/_lib/master-value-problems.test.ts) |
| 114 | Edit call could not change When | 9c8252eb (110) | src/server/communication/update-communication.test.ts |
| 115 | NRIC was checked only on the second submit | 9c8252eb (110) | src/server/contacts/save-contact-form.test.ts |
| 116 | The contact audit line listed fields that did not change | 9c8252eb (110) | src/server/contacts/contact-change-text.test.ts |
| 117 | Typing in a field did not clear only that field's server message | 9c8252eb (110) | src/app/(staff)/_shared/hide-field-errors.test.ts |
| 118 | Typing in a date box dropped characters | 80da2693 (111) | src/components/ui/mark-dirty-after-event.test.ts ; src/components/ui/DateInput.test.tsx |
| 119 | Dialogs were hidden under the page and company pickers cut their list | 80da2693 (111) | src/components/ui/has-newer-modal.test.ts ; src/components/ui/trap-targets.test.ts |
| 120 | System notices could be hidden for good | 80da2693 (111) | src/app/(staff)/_shared/notices-not-hidden.test.ts |
| 121 | Sign-in errors stayed after the person typed | 80da2693 (111) | src/app/(auth)/login/sign-in-problems.test.ts |
| 122 | Answer dates in Ask Score showed as 2025-04-30 | 80da2693 (111) | src/components/shell/ask-score/friendly-dates.test.ts |
| 123 | The error summary jumped and fields changed height when errors were fixed | ba20b843 (112) | src/app/(staff)/_shared/form-summary-top.test.ts ; src/app/(staff)/_shared/pin-field-height.test.ts |
| 124 | Internal field names appeared in messages | ba20b843 (112) | **new:** src/lib/validation/validation.regressions.test.ts (also: src/lib/validation/issue-subject.test.ts, src/lib/validation/plain-issue-message.test.ts) |
| 125 | The address marked fields required before any address box was filled | ba20b843 (112) | src/app/(staff)/companies/_components/address-started.test.ts |
| 126 | Long names were not clipped to one line with a full name on hover | c968a0f4 (113) | src/components/ui/ClipName.test.tsx |
| 127 | Ask Score "Looking at" used a guessed company name | c968a0f4 (113) | src/components/shell/ask-score/read-client-name.test.ts |
| 128 | User emails did not wrap at the @ | c968a0f4 (113) | src/app/(staff)/setup/users/_components/MemberIdentity.test.tsx |
| 129 | Dialog buttons went off screen at 200% zoom and the bottom menu lost labels | c968a0f4 (113) | src/styles/narrow-layout.test.ts |
| 130 | Envelope titles showed as a code, or an ID number unmasked | 3e6864bd (114) | **new:** src/lib/labels/labels.regressions.test.ts (also: src/lib/labels/readable-envelope-title.test.ts, src/lib/labels/is-stand-in-envelope-title.test.ts) |
| 131 | Plurals read "1 documents" | 3e6864bd (114) | **new:** src/lib/labels/labels.regressions.test.ts (also: src/lib/labels/count-noun.test.ts) |
| 132 | Action toasts closed while hovered or too early | 3e6864bd (114) | src/components/ui/toast-hold.test.ts |
| 133 | The Forms badge counted all responses, not new ones | 3e6864bd (114) | tests/integration/forms-new-responses.test.ts ; src/lib/labels/new-form-responses-label.test.ts |
| 134 | The e-signing stage accepted an envelope of another company | 3e6864bd (114) | src/app/(staff)/tasks/[id]/_lib/load-envelope-stage-choices.test.ts ; src/server/tasks/ensure-envelope-for-task.test.ts |
| 135 | The Generate badge counted optional blanks as errors | fc34637e (115) | src/app/(staff)/documents/generate/_components/WizardMasterStep.test.tsx |
| 136 | Typed AGM times printed in the typed form, not "2:30 pm" | fc34637e (115) | **new:** src/lib/time/time-and-date.regressions.test.ts (also: src/lib/time/format-time-text.test.ts) |
| 137 | A value ending in a full stop doubled the sentence's full stop | fc34637e (115) | **new:** src/lib/templates/templates.regressions.test.ts (also: src/lib/templates/drop-doubled-stop.test.ts, src/lib/templates/oak-doc/fill-oak-doc-doubled-stop.test.ts) |
| 138 | Generation that made no progress left an endless spinner | fc34637e (115) | src/app/(staff)/documents/generate/_lib/is-slow-run.test.ts ; src/app/(staff)/documents/generate/_lib/run-generation-batch.test.ts |
| 139 | New agreement did not say a client had no current officers | fc34637e (115) | src/app/(staff)/companies/[id]/_components/NewAgreementForm.test.tsx |
| 140 | Saved messages after a redirect did not show on a plain-HTTP install (Secure cookie) | 41fcb1aa (116) | src/lib/ui/set-flash-message.test.ts ; src/lib/ui/flash-cookie.test.ts |
| 141 | Picking a company did not clear its stage error | 41fcb1aa (116) | OPEN, none: component state in a client form; no test reads it |
| 142 | A company with a future incorporation date showed no "Not yet incorporated" | 41fcb1aa (116) | src/lib/labels/is-not-yet-incorporated.test.ts |
| 143 | Staff forms showed the browser's own "Please fill out this field" bubble | 908b28f8 (117) | tests/integration/forms-field-errors.test.ts |
| 144 | A button with its own action (Remove logo) was taken over by the form save | 908b28f8 (117) | src/app/(staff)/_shared/submitter-has-own-action.test.ts |
| 145 | Made-up service-parameter dates caused an error instead of a message | 908b28f8 (117) | src/app/(staff)/services/actions/read-parameter-values.test.ts ; src/server/catalog/parameter-value-matches.test.ts |
| 146 | Action toasts did not always stay their full 8 seconds | 908b28f8 (117) | src/components/ui/toast-timers.test.ts |
| 147 | A date message showed twice for one field | 908b28f8 (117) | src/components/ui/date-message-once.test.tsx |
| 148 | Blank password messages were unclear | 908b28f8 (117) | src/app/(auth)/change-password/actions/blank-password-errors.test.ts |
| 149 | Sign-in lost an email typed or autofilled before the page finished loading | 5ee0d0c3 (118) | **new:** src/app/(auth)/login/LoginForm.regressions.test.tsx (also: ) |
| 150 | Form messages for backup import, reset and forgot password showed under the wrong field | 5f3b9e2a (119) | src/app/(auth)/forgot-password/actions/request-reset-action.test.ts ; src/app/(auth)/reset-password/actions/reset-password-action.test.ts ; src/app/(staff)/setup/backup/import/_components/ImportNowForm.test.tsx |
| 151 | The backup schedule and link-contact search selects lost their value after React reset the form | 5f3b9e2a (119) | not unit-testable: needs a browser (React form reset); not in a node unit test |
| 152 | The signed-copy test timed out on a shared CI runner (5 s default, Chrome makes a PDF) | a4a83c1e (122) | not unit-testable: test-only fix, not a product bug |

## Commits with no product bug fix

- 68 (82786c4b): feature: act tools and approvals
- 69 (ec249b86): feature: Score triggers over HTTPS
- 70 (2300c4cf): feature: Ask Score answers return to Oakportal
- 71 (a145b5db): feature: thinking status and Markdown answers
- 72 (91064294): feature: new Score tools
- 74 (7667b09e): (see rows)
- 81 (cfd52cc1): test-only: e2e flow used a fixed NRIC (not a product bug)
- 91 (b93c3dd5): feature: Oakcloud Word template generation
- 97 (559a47f8): test-only: gate fix after merges
- 103 (883b4b73): test-only: gate fix after merges
- 105 (c5558dc4): (only the one bug above)
- 106 (ae1011b3): test-only: e2e flows follow renamed labels
- 120 (852f88d6): docs and CI workflow
- 121 (2e1b6755): CI setting (OAK_CHROME path)
- 123 (6a38c46a): feature: versions and update check

## Verified by reverting

For each line the fix was undone by hand in the code (a mutation that restores the old behaviour), the new test file was run, and the code was put back exactly. `git diff` shows no production change. 32 of the new tests were checked this way, over time and dates, templates, markdown, labels, Score, sorting, billing, validation, tasks, sign-in and sessions.

- doubled full stop returns
- retry minted a fresh question id
- slashless https: link allowed
- numbers in text sorted as text
- "0 document"/plural misuse
- "a.m./p.m." dotted times refused
- billed row cancelled by repair
- SSIC with wrong length kept
- resume ignores earlier status
- non-breaking space counted as content
- open fence left open
- selection reached off-screen rows
- ID number shown unmasked in envelope title
- bracketed (ACRA) not ignored in name match
- hours past 23 accepted
- poll never stops after failures
- script links kept in exported answers
- id list chunking drops ids
- code file name shown as is
- date read month first
- choice question with one choice allowed
- Keep me signed in ignored
- unreadable time swallowed instead of posted as typed
- reversed range accepted
- results shown as current while loading
- today counted as future
- one-character reveal reason accepted
- shareholdings over 100% allowed
- "company id" shown in messages
- Defer to today allowed
- http origin accepted
- sign-in email emptied by the first render

Reverted against existing tests (they failed as they should): flash cookie Secure flag, ask-score-send-failed, drop-doubled-stop, far-future date message, prune-selection, name-match-key.

One guard did not bite: removing `url.search || url.hash` in `parseScoreOrigin` changes nothing because the first check (`/[\s?#@]/`) already refuses those entries. It is a redundant guard, left in place.

## New test files

- src/lib/time/time-and-date.regressions.test.ts: typed times and dates, date-and-time wire, past-date warning
- src/lib/templates/templates.regressions.test.ts: doubled full stop, blank template content
- src/lib/markdown/markdown.regressions.test.ts: safe links, neutralised export, open code fence
- src/lib/labels/labels.regressions.test.ts: plurals, readable file and envelope names
- src/lib/score/score.regressions.test.ts: question id, trigger origins
- src/lib/sort/sort.regressions.test.ts: sort order, selection, paging, id chunks
- src/lib/validation/validation.regressions.test.ts: shareholding total, SSIC, name match, choices, date range, reveal reason, choice wording, issue subject
- src/server/billing/billing.regressions.test.ts: duplicate repair plan, Defer date
- src/server/tasks/tasks.regressions.test.ts: resume status, Ask Score polling, session length, stale search
- src/app/(auth)/login/LoginForm.regressions.test.tsx: email typed before the page loaded

## Findings that are not bugs

- deriveQuestionId joins workspace id and webhook id with "|". Two different pairs could give the same text if an id contained "|" (for example "a|b" with "c" and "a" with "b|c"). Real ids are cuids and uuids, which never contain "|", so no question can collide today; the property test only uses ids made of letters and digits. A length-prefixed join would remove the question.
- parseScoreOrigin has a guard that cannot be reached (see above).

## Still open

- Row 96: restore notes name workspaces only to people who may switch to them; needs an integration test.
- Row 109: stage numbers start at 1; the number is written inside JSX with no test.
- Row 141: picking a company clears its stage error; client component state.

## Tester feedback, 22 Dec 2026 (second set)

| Bug | Pinned by |
|---|---|
| The question drawer asked to discard after a save | FieldEditDrawer.saved.test.tsx |
| A refused question save cleared typed text | FieldEditForm.kept.test.tsx |
| Changes made with buttons closed the drawer without a question | button-changes.dirty.test.tsx |
| Escape in a menu inside a drawer also closed the drawer | useDismiss.escape.test.ts |
| Empty repeating section printed its title in the PDF | build-pdf-items.empty.test.ts |
| The "..." button stuck out beside a long question; uneven labels | forms-layout.test.ts, forms-choice-row.test.ts |
| "Not in ACRA data" and "Not set" beside an ACRA date | ComplianceCard.test.tsx |
| Back lost the list's filters and page | back-trail tests |
| Back to a deleted response or draft showed "Not found" | ResponseDeleteButton.test.ts, DeleteDraft.trail.test.ts |
| A page past the end showed an empty list | tests/integration/list-pages-past-the-end.test.ts |
| Every response read "Unnamed respondent" | respondent-name-from-answers.test.ts, forms-respondent-name.test.ts |
| A company name could be sent without "Check name" | hold-for-name-check.test.ts, forms-name-check-hold.test.ts |

## Leftovers of 22 Dec 2026

| Bug | Pinned by |
|---|---|
| Escape in the folded "More" tabs, or on an open info tip, also reached the drawer | escape-keeps-drawer-open.test.tsx, PriorityMore.test.tsx, InfoTip.state.test.tsx |
| Saving "Who files" on a deadline forgot a filing note typed beside it | watch-typed.test.ts |
| Sign-out kept the Back trail of the person before | clear-trails.test.ts, ProfileMenu.test.tsx |
| Next in the e-signing wizard dropped keyboard focus; Back to step 1 went to the wrong card | use-focus-heading-after-back.test.ts, NewEnvelopeWizard.test.tsx |
| The service drawer showed deadline keys such as agm-due | ServiceNextDeadlines.test.tsx, services-next-deadline-linked.test.ts |
| A split ID number, or one joined to other text, showed in a file name; a draft's download, a form title and the export name were not masked | mask-split-id-text.test.ts, upload-download-names.test.ts, forms-draft-staff.test.ts |
| The response search read every intake item for each response | proposal-source-index.test.ts |
| "Getting the lists..." went before the new lists showed | AddFieldForm.test.tsx |
| "na" in an ACRA text column sorted in among real values | acra-paging.test.ts |
| The ACRA CSV was always in name order | csv-export.test.ts, acra/page.test.tsx |
| Next on the Communication tables jumped to the top of the page | communication/page.test.tsx |
| Vault search, vault history and response history stopped at a limit without saying so | VaultSearchView.test.tsx, load-vault-history.test.ts, forms-review-state.test.ts |
| Rates sorted by Source differed between the All and Latest views | rate-sort-value.test.ts |

## Deep review, 25 Dec 2026

| Bug | Pinned by |
|---|---|
| A later signer did not see what earlier signers had typed, ticked and dated | tests/integration/esigning-other-answers.test.ts, esigning-public-privacy.test.ts |
| After a corrected email the new person was never asked to agree, and the certificate showed the other person's consent | tests/integration/esigning-fix-resend.test.ts |
| A signer who had just signed still got the corrected email; a late consent or refusal from the old link landed on the new person | tests/integration/esigning-fix-resend.test.ts, esigning-decline-voided.test.ts |
| Thai, Korean or an emoji typed by a signer printed as "?" in the signed PDF | find-unfit-answers.test.ts, name-unprintable.test.ts, tests/integration/esigning-field-answers.test.ts |
| A document corrected while in a draft envelope never showed as signed | load-signed-dates.test.ts, tests/integration/esigning-source-changes.test.ts |
| A document edited after everyone signed stopped its signed files for good | tests/integration/esigning-source-changes.test.ts |
| Declining an envelope that was just voided was recorded and mailed | tests/integration/esigning-decline-voided.test.ts |
| A company could be deleted while signers held links to its envelopes | tests/integration/archive-company-stops-work.test.ts |
| A vault file in the recycle bin could be sent for signing | tests/integration/esigning-source-changes.test.ts |
| A document nobody signed came back named "(signed)", and nothing said its typed signature lines stay empty | signed-copy-name.test.ts, sharepoint-names.test.ts, count-typed-lines.test.ts, tests/integration/esigning-source-changes.test.ts, resolution-signature-blocks.test.ts |
| A signer was not told when what earlier signers filled in could not be read, and could sign without it | page.test.tsx, SigningSurface.test.tsx (public signing page) |
| A draft of a deleted company could still be sent, and signers got live links | find-send-problems.test.ts, tests/integration/esigning-deleted-company.test.ts |
| A document that came back from reading and was then signed was filed as "(sent for reading)" | signed-copy-name.test.ts, tests/integration/sharepoint-filing.test.ts |
| The audit trail called a document sent for reading a signed copy | tests/integration/sharepoint-filing.test.ts |
| One press with the saved signature signed over words and ticks of others that were never shown | page.test.tsx, tests/integration/esigning-auto-sign-reads-first.test.ts, esigning-other-answers.test.ts |
| A director recorded with a future start signed and printed from today; one with a future end was dropped at once (JOURNEYS-1) | is-in-office.test.ts, officers-in-office-rule.test.ts, tests/integration/officers-in-office.test.ts |
| "End appointment" could not correct a wrong future end date | tests/integration/officers-in-office.test.ts, officer-term-text.test.ts |
| An intake item could be linked only to one of the first records of a list, and by name, so to the wrong one of two with the same name (JOURNEYS-3) | tests/integration/intake-link-search.test.ts, tests/intake-link-browser.test.ts |
| Typing in a company picker that already had a company went behind the old name | tests/intake-link-browser.test.ts |
| After a save a select showed the choice from before, and a second save sent that back (JOURNEYS-6) | tests/select-after-save-browser.test.ts |
| A new company started with 31 December as its year end, so deadlines were made for a date nobody chose (JOURNEYS-12) | companies/new/page.test.tsx |
| Editing a fee, a default fee or an agreement fee changed its currency to SGD and lost its custom label, order or tiers; the history did not say so (MONEY-6, MAINTAIN-1, MAINTAIN-2) | tests/integration/fee-edit-keeps-the-rest.test.ts, read-fee-line-form.test.ts, agreements-fixes.test.ts |
| A filing made up to a service's end date earned no fee once the service was ended, also when the end date was still ahead (MONEY-8) | tests/integration/billing-ended-service.test.ts |
| A web page embedded in a Word file put pictures from the server's disk or network into the PDF (SECURITY-1) | safe-word-copy.test.ts, generated-document-word-edit.test.ts, word-template-generation.test.ts |
| LibreOffice was given the server's whole environment | convert-docx-to-pdf.test.ts |
| The Roles page said Manager and Staff work on "assigned companies"; they see all (SECURITY-3) | role-description.test.ts |
| A signed document still offered "Send for e-signing" as its main button (LOOKS-1) | documents/generated/[id]/page.test.tsx, GeneratedMoreMenu.test.tsx |
| Long company names in Billing were cut with no "…"; the publishing card broke its links letter by letter (LOOKS-9, LOOKS-10) | tests/long-words-on-screen-browser.test.ts |
| A filing billed by one service was billed again by a former service once the first was ended or paused (found in review) | tests/integration/billing-ended-service.test.ts |
| "Review again" could bring back a bill beside another service's bill for the same filing | tests/integration/billing-ended-service.test.ts |
| A small Word file could keep the server busy for hours: the new encoding check, and the older check of how deep a file is nested | word-check-speed.test.ts |
| A Word file with its own data in GB2312 or Shift_JIS, or with an "encoding" attribute further on, was refused | holds-embedded-page.test.ts |
| An OpenDocument text dressed as a Word file reached LibreOffice unchecked | safe-word-copy.test.ts, convert-docx-to-pdf.test.ts |
| An officer's end date still to come could be changed but not taken back | tests/officer-end-date-browser.test.ts, tests/integration/officers-in-office.test.ts |
| Link to a record said "No contact matches." to a person who may not read contacts | tests/intake-link-browser.test.ts, documents/intake/page.test.tsx |
| A backup over 50 MB failed with the limit for uploads, and was built in memory as a whole | tests/integration/backup-reliability.test.ts, tar-archive.test.ts, backup-units.test.ts |
| A scheduled backup that failed left its job green ("Ran 1 of 1") and was not tried again before the next turn | backup-reliability.test.ts |
| Nobody was told that no backup was scheduled, or that the last good one was old | build-backup-notices.test.ts, backup-reliability.test.ts, backup-view.test.ts |
| One damaged file made every backup fail | backup-reliability.test.ts |
| A Word template file the disk refused to read was called missing, and the backup looked good | workspace-backup-template-files.test.ts |
| A backup that had left files out showed as a green "Completed" | backup-view.test.ts |
| After a crash a workspace stayed read-only until somebody restored or imported, and a cut-off backup stayed "In progress" for ever | backup-reliability.test.ts |
| A job whose work failed in every workspace showed as succeeded | job-result.test.ts, judge-job-status.test.ts |
| With a damaged file, the last backup that still had it whole was removed after the number to keep, and Home said nothing | tests/integration/backup-review.test.ts, split-surplus-backups.test.ts, build-backup-notices.test.ts |
| A restore kept a damaged file and counted it as put back | backup-review.test.ts, workspace-backup-template-files.test.ts |
| A backup with more records than a restore opens showed as good without a word | backup-view.test.ts, backup-review.test.ts |
| A backup cut off by a restore stayed "In progress" until the server restarted | backup-review.test.ts |
| A disk that filled up while files were put back gave "Something went wrong" | backup-review.test.ts |
| A backup whose checksum could not be read left its whole file on disk | backup-review.test.ts |
Each test was seen to fail with its fix taken out.

| Bug | Pinned by |
|---|---|
| Rewording a question or a choice put the new words over answers already given (DOCUMENTS-4) | response-questions.test.ts, forms-answer-wording.test.ts |
| The answers to a removed question were not shown on the page, in the PDF or in the export (DOCUMENTS-5) | response-questions.test.ts, export-columns.test.ts, build-pdf-items.test.ts, ResponseAnswersCard.test.tsx, forms-answer-wording.test.ts |
| Of two people editing one question, the second undid the first without a word (DOCUMENTS-10) | forms-answer-wording.test.ts, question-version.test.ts, save-form-field-action.test.ts |
| "Send to intake" on a response sent nothing and opened the whole inbox (LOOKS-2) | responses/[rid]/page.test.tsx |
| A link to an intake item showed "All caught up" when nothing else was waiting | intake/page.test.tsx |
| Plain text under an ID number key went to the AI unmasked once its question was removed | response-questions.test.ts, automation-ai-review.test.ts |
| A draft or open page sent after a rewording was stored under words the person may not have seen, without a note | forms-answer-wording.test.ts |
| An answer was in no export column or PDF when an information block or hidden question took its question's key | response-questions.test.ts, export-columns.test.ts, ResponseAnswersCard.test.tsx |
| The respondent's own PDF could carry staff notes and removed hidden answers | forms-answer-wording.test.ts |
| "This question was edited after this answer" stood beside a blank answer | build-pdf-items.test.ts, ResponseAnswersCard.test.tsx |

## Steps of Generate documents, 25 Dec 2026

| Bug | Pinned by |
|---|---|
| "Auto-place signature block" put boxes on a document that only goes along to be read, and sent its text to the AI connector | tests/integration/esigning-ai-placement.test.ts |
| A draft envelope that opened at "Place fields" or at the check said nothing of a signature block without a signer until another step was opened | use-wizard-controls-steps.test.tsx |
| Where the two cards of the intake inbox do not fit beside each other, a link to one item opened at the top of the list, with the item far below; on a phone, and with a menu beside them up to 1,000 px | tests/intake-asked-browser.test.ts |
| Somebody who may not send got a changed record into a draft without it being shown first | tests/integration/generate-browser.test.ts |
| "Auto-place signature block" answered with an empty line when every document only goes along to be read | tests/integration/esigning-ai-placement.test.ts |
| Found in review, before release: a stop while documents were finalised did not say which were | batch-envelope-halfway.test.ts |
| The same: more than 50 people were refused only after the documents were finalised, with no way on | batch-envelope-stops.test.ts |
| The same: a colleague's change in a document nobody had opened went in unsaid | batch-envelope-not-shown.test.ts |
| The same: the boxes of a letter without a signature block were never placed once signers were added | place-waiting-fields.test.ts |
| The same: an envelope left half made by a stopped server was called changed, and ready, with a document missing | batch-envelope-halfway.test.ts |
| The same: a voided, declined or sent envelope was called ready | batch-envelope-seal.test.ts, BatchResultCard.test.tsx |
| The same: long names could not be read on a phone | batch-envelope-browser.test.ts |

## The look of the template editor, 25 Dec 2026

Each test was seen to fail with its fix taken out.

| Bug | Pinned by |
|---|---|
| The three parts of one date (day, month, year) all read "Resolution date" in a template and its preview | field-placeholder.test.ts, name-missing-fields.test.ts, tests/template-editor-browser.test.ts, tests/integration/template-sections.test.ts |
| Lines of the template editor broke elsewhere than in the made document: the ground of a field took room, spaces at the end of a line pushed words down, the workspace's margins and the Letter width were not used, and at 1440 px the Sections column made the paper narrower than A4 | tests/template-editor-browser.test.ts |
| The green of a field, or the edge of the one the cursor is in, covered the letter beside it ("S$" before a price, a comma after a date) | tests/template-editor-browser.test.ts |
| When the toolbar took a second row, its dividing lines stood alone at the end of a row and alignment buttons were split over two | tests/template-editor-browser.test.ts |
| The workspace's page margins were cut off in their box in the template editor | tests/template-editor-browser.test.ts |
| Two looks of a date that differ in a leading zero read the same in a template | field-placeholder.test.ts, field-token-highlight.test.ts |
## Resolutions, dates and agreements, 25 Dec 2026

| Bug | Pinned by |
|---|---|
| A resolution template opened with an empty "Heading / Wording" although its standard resolutions were stored with it | setup-resolutions.test.ts, generate-sections-browser.test.ts |
| A date whose look was stored without all its parts printed whole | date-look.invariants.test.ts |
| "Has no text yet" was said for every reason a template gives no document, also for an agreement's template of many pages | setup-agreement.test.ts |
| A document read again kept its sections in the old order on the page | put-live-document.invariants.test.ts, generate-sections-browser.test.ts |
| "Dated this 25 Dec 2026 day of 25 Dec 2026": a template converted before dates and letters were carried over from Word stayed in use, and nothing said so | setup/templates/[id]/page.test.tsx, convert/page.test.tsx |
| Resolutions typed without "##", and those an automation or an agent gave, gave way to the template's own | start-resolutions.invariants.test.ts, setup-resolutions.test.ts, automation-prepare-document.test.ts |
| Words written in the blank resolution, or in the typed ones of an older draft, were lost when the list changed | follow-sections.invariants.test.ts, generate-sections-browser.test.ts |
| A resolution that was on did not print where the place for resolutions was off by default | start-resolutions.invariants.test.ts |
| A Word template that starts with standard clauses opened blocked by them, each to be taken out by hand | word-template-features.test.ts |
| A stored resolution that could not be read was missing in silence | start-resolutions.invariants.test.ts |
| The agreement somebody chose did not give its dates and term, and one cancelled since still printed | setup-agreement.test.ts |
| An optional part of a standard clause had no switch, and a draft with ticks of a removed resolution could not be made | LiveDesk.test.tsx, setup-resolutions.test.ts |
| Lines on the page of Generate documents broke elsewhere than in print, for the workspace's margins and Letter | live-paper-browser.test.ts |
| "Preview PDF" of a template left out the resolutions it starts with | setup-resolutions.test.ts |
| After Resume, the answer to a question that comes from a resolution's clause looked blank although the draft held it | generate-sections-browser.test.ts |
| An older draft with typed resolutions lost a heading or a wording somebody had changed in its small box, and showed resolutions again whose place was switched off | follow-sections.invariants.test.ts, setup-resolutions.test.ts |
| The browser tests of Generate documents looked for a list button and step names from before the three steps | generate-sections-browser.test.ts |
| Turning on a new version of a Word template left the older version on too: two of one name | switch-template.test.ts |
| The note on an older conversion led to a page that is not there when the Word template was in the recycle bin or deleted, and to converting again when a newer version was made already | older-conversions.test.ts, page.test.tsx of the template |
| Nothing listed the templates an older converter had made | page.test.tsx of the template list, older-conversions.test.ts |
| The note on an older conversion also stood on templates that print right, was shown to people who may not convert, and stayed after a correction by hand | older-conversions.test.ts, conversion-check.invariants.test.ts, page.test.tsx of the conversion report |
| On a phone, messages covered Save & Exit and Generate, and in the editors the save bar | tests/toast-above-bar-browser.test.ts |
| An agreement cancelled after its document was made still went into an envelope | batch-envelope-stops.test.ts |
| A draft envelope from before Generate documents had three steps placed no boxes once its signers were added | place-waiting-fields.test.ts |
| A question was labelled "Agreement agreement date" | field-label.test.ts |

## Scopes of work kept as Word files, 26 Dec 2026

| Bug | Pinned by |
|---|---|
| An engagement letter whose scope of work came from Oakcloud as a Word file could not be made at all | scope-wording.test.ts |
| After such a scope was written again in Setup, older agreements printed "Word-native partial. Open the Word document…" in the client's letter | scope-wording.test.ts, scope-wording.invariants.test.ts |
| A new agreement with a Word scope of work stored that notice as its wording | scope-wording.test.ts |
| A section published over its Word file could not be put back | convert-word-sections.test.ts |
| After "Use this wording", or an update from a version that printed the notice, a letter that was already final went out for signing with the old text | final-letter-scope.test.ts |
| A scope of work that names another section printed `{{> name}}` in the letter, because saved text writes it as `{{&gt; name}}` | scope-wording.test.ts, scope-wording.invariants.test.ts |
| A letter that prints only fees or companies was stopped for a scope of work it does not print | scope-wording.test.ts, word-template-agreement.test.ts |
| "Use this wording" lost which Word file was agreed | final-letter-scope.test.ts, agreement-word-files.test.ts |
| Backups, Restore Word files and the import left out Word files that only an agreement names | agreement-word-files.test.ts |
| Two people pressing Convert all were told that converted sections were still Word files | convert-word-sections.test.ts |
| An agreement in effect whose Word scope of work is lost for good could never print that service again | effective-scope.test.ts, take-scope.invariants.test.ts |
| A Word letter whose services stand behind a condition that is not met was stopped for a scope of work it does not print | word-template-agreement.test.ts |

## Section library, 26 Dec 2026

| Bug | Pinned by |
|---|---|
| A clause used only as a standard resolution of a template counted as not used: it could be archived, and Publish did not name the template | tests/integration/section-where-used.invariants.test.ts |
| So did a section used by a template kept only as HTML, or pinned in a Word template | tests/integration/section-library-review.test.ts, section-where-used.invariants.test.ts |
| A signature block in a scope of work printed in the letter with nobody to sign it | tests/integration/section-library-review.test.ts, agreement-letter-oakportal.test.ts, holds-open-sign-line.test.ts |
| The heading of a numbered resolution from "Add section" printed twice as a standard resolution | heading-once.invariants.test.ts, tests/integration/section-library.test.ts |
| Services were named to somebody who may not see the service catalogue | tests/integration/section-library-review.test.ts |
| A long name of a section was cut on its page and in the list, and on a phone a long "Used in" pushed the wording off the screen | tests/section-library-browser.test.ts |
| A section kept only as HTML opened empty, and publishing only its settings said "This section is empty" | tests/section-library-browser.test.ts, section-library-review.test.ts, page.test.tsx of the section |
| A section that is only a signature block was refused as "older text" as a standard resolution | tests/integration/section-library-review.test.ts |
| Refusals said "partials" | tests/integration/section-library-review.test.ts |

## Joins of 26 Dec 2026

| Bug | Pinned by |
|---|---|
| A line to sign in a scope of work was not named when the agreement's copy is a notice and its words come from the Word file | tests/integration/word-section-library.test.ts |
| Emptying the recycle bin removed a section that only an agreement's Word copy names, or the copy it may go back to | tests/integration/clearing-joins.test.ts |
| The agreement's page led to a section in the recycle bin, which was "not found", to write it again | tests/integration/clearing-joins.test.ts, ScopeProblemsCard.test.tsx |
| A section that is still a Word file was called missing in a template that prints it | tests/integration/clearing-joins.test.ts, missing-sections.test.ts |
| A draft whose text says that a section was missing, or whose scope of work did not print, was "Complete" on its page and in an automation's run, and Finalise then refused it | tests/integration/finalise-stops.test.ts |
| A gap in a scope of work was counted as a blank to fill in, which nobody can | tests/integration/finalise-stops.test.ts |
| A new document of an old Word conversion that prints a library section with a date in parts was made with the date whole three times, and Finalise refused it at once | tests/integration/repaired-sections.test.ts |
| So did such a section print in a template written here, on its own page and in a copy of its words | tests/integration/repaired-sections.test.ts |
| A date in parts in a scope of work printed whole in each part of the letter | tests/integration/repaired-sections.test.ts, print-scope-looks.test.ts |
| Why a document cannot be made was said twice on one page: above it, and again as "Still needed" | BlankStepper.test.tsx, DraftBody.test.tsx |
| Two notices told of the templates a draft goes on without, one with their names and one with their number | draft-left-out.test.ts, GenerateWizard.test.tsx |
| On a phone the row of a draft that has made nothing yet said "Select" with nothing to select | src/styles/tablet-layout.test.ts |
| "Save to library" kept the heading of a numbered section in the template's copy of the words, so its paper showed it twice until the page was opened again, and Publish asked about words nobody changed | tests/template-sections-browser.test.ts, tests/integration/template-sections-joins.test.ts |
| A numbered section of the library put into the text of a template lost its heading | tests/template-sections-browser.test.ts |
| "Add section" offered Word sections, text from before the editor and scopes of work with a signature block, which print nothing or cannot be signed | tests/template-sections-browser.test.ts, tests/integration/template-sections-joins.test.ts, not-addable-text.test.ts |
| An old conversion turned into sections before its dates and letters were put right kept the mistakes | tests/integration/template-sections-joins.test.ts |

## Recycle bin and "Remove all but…", 26 Dec 2026

| Bug | Pinned by |
|---|---|
| A document batch already started stopped when its template went to the recycle bin | clear-templates.test.ts |
| Emptying the recycle bin removed a section that a template still in it prints | clear-templates.test.ts |
| A template restored alone after a clearing printed "[missing partial: …]" in place of its section, and its page said "Complete" | missing-sections.test.ts, missing-sections.invariants.test.ts, FillStep.test.tsx |
| Emptying the recycle bin removed a section that a started batch prints by its own version | missing-sections.test.ts, missing-sections.invariants.test.ts |
| A Word template whose file cannot be read was not ticked to stay in a clearing, though it may hold a service agreement | clear-templates.test.ts |
| The clearing script took a copy of two tables for a copy of the database | clear-templates-script.test.ts |
| A clearing left the list of the recycle bin after 200 later moves, and with it Restore all | clear-templates.test.ts |
| Moving a scope of an old service or agreement to the recycle bin said nothing of it | cleared-template-pointers.test.ts |

## Document generation, feedback of 26 December 2026

| Bug | Test that pins it |
|---|---|
| Only people with the post of a list could be switched on, so "Choose who to list under Secretary" could not be answered for a company whose secretary was not known as one, nor for a list inside a standard clause | setup-people.test.ts, generate-browser.test.ts |
| Somebody put on a list of a company with nobody for it was gone at Generate: such a list was left out of what the page keeps | generate-browser.test.ts |
| The empty details of a person from the contacts counted as the company's, so their role and ID number were not asked | with-pattern-fields.test.ts, generate-browser.test.ts |
| The questions had a scroll of their own beside the page, and on a phone the document had one above them | live-editor-browser.test.ts, generate-browser.test.ts |
| An answer, a person or a date changed in one document changed the others | keep-change.invariants.test.ts, generate-browser.test.ts |
| "Dated this 23 Dec 2026 day of 23 Dec 2026, 23 Dec 2026" in templates converted before a field could print a part of its date | repair-old-conversion.invariants.test.ts, resolution-word-print.test.ts |
| A year alone ("yyyy") in the title of a Word field, and day or year in capitals (DD/MM/YYYY), were not read as a date's print | oak-doc/hardening.test.ts |
| Resolutions of an old conversion printed in Oakportal's font and larger than the page | repair-old-conversion.invariants.test.ts, resolution-word-print.test.ts |
| "Complete" and "No blanks" were said with nobody listed, somebody not chosen or a resolution without words | document-to-do.test.ts, open-points.test.ts, BlankStepper.test.tsx |
| Generate documents opened with the choices of the last batch, from the browser tab | wizard-instance.test.ts, generate-browser.test.ts |
| What was left unfinished stood in no list, and a second window saved over the first without a word | generation-list-and-drafts.test.ts, save-drafts.test.ts |
| A box that was clicked moved away under the mouse while the page went to its place, so a double click missed it | live-editor-browser.test.ts |
| A document that lists a contact with an e-mail and a phone was refused at Generate, "Something changed after this page was opened", because the value " / +65 …" was compared without its first space | align-live.test.ts |
| A draft of an old conversion opened and could not be saved: its parked sections and removed people were not repaired with its text | old-drafts.invariants.test.ts, repair-old-live.test.ts |
| Finalise and the envelope printed an old draft as it was stored, not as its page showed it | old-drafts.invariants.test.ts |
| A date a person had written in a template of Oakportal's own, or two of three parts of a date, was changed by the repair for old conversions | repair-old-conversion.invariants.test.ts, old-drafts.invariants.test.ts |
| A document with an empty list of people or a resolution without words was finalised, or handed on by an automation, without a word | open-points.test.ts |
| A window that was behind said only "Not saved", and its Generate took the newer draft away; two windows made the documents twice | save-drafts.test.ts, generation-list-and-drafts.test.ts, generate-drafts-browser.test.ts |
| What could not be saved was tried again only at the next key and was gone after a reload | use-batch-draft.test.ts, generate-drafts-browser.test.ts |
| Somebody added by hand to a document without a signature block was no signer of its envelope | batch-envelope-added-person.test.ts |
| After "Add person", Cancel or Escape the keyboard stood nowhere | generate-browser.test.ts |
| A made draft had no way to its details and envelopes | GeneratedMoreMenu.test.tsx |
| A draft opened without its deleted templates and companies and said nothing | draft-left-out.test.ts |

## A template as a list of sections, 26 Dec 2026

| Bug | Pinned by |
|---|---|
| Resolutions given in a batch, a draft or an automation were dropped when the template had no place for them, and its own printed | tests/integration/given-resolutions.test.ts |
| Saving the details of a template that was stored only as HTML deleted its text, and its page said "Nothing here yet" | tests/integration/template-publish-guards.test.ts |
| A section whose wording is gone could be published, printed "[missing partial: …]" and finalised | tests/integration/template-publish-guards.test.ts |
| "Make its own copy" did nothing to a section that is only a link and said it did; Undo stuck after "Save to library" | section-editing.invariants.test.ts, tests/template-page-truth-browser.test.ts |
| Words typed while "Save to library" ran were lost, and a double press made two sections | tests/template-page-truth-browser.test.ts |
| The paper of a template kept the library's old words after they changed, also through Publish | tests/template-page-truth-browser.test.ts |
| On a phone the section chosen in the list stayed behind the bars; a row moved by the arrow keys left the screen; Remove lost the keyboard | tests/template-page-truth-browser.test.ts |
| Text outside sections was named with a word cut in two, or half an emoji that made Publish refuse | title-of-text.test.ts |
| A draft could not be saved any more once somebody added a section for each director, took a director out and then removed the section | live-sections.invariants.test.ts, draft-sections.invariants.test.ts |
| A saved draft with a switch for a section its template no longer had did not open | document-sections.test.ts |
| Words typed in an added section were lost once its library section was renamed, changed, binned or could not be read | typed-words-stay.invariants.test.ts |
| Numbered sections went to the end once the place for resolutions was gone; "Dear Sir" passed as their headline | resolutions-place.test.ts |
| The tab said something was open and the bar beside Generate did not | document-open.invariants.test.ts |
| What was written about a person was gone when they came back after Generate | taken-out-people-keep-words.test.ts |
| Undo after "Put them in" took the resolutions out and did not give them back | generate-sections-browser.test.ts |
| The browser's Back left an unsaved draft without asking | leaving-by-back-browser.test.ts |

## After the join of sections, scopes and drafts, 26 Dec 2026

| Bug | Pinned by |
|---|---|
| A Word letter whose file held a note about a Word file in the place of a scope of work was finalised, put in envelopes and sent | tests/integration/word-letter-notice.test.ts, word-file-has-notice.invariants.test.ts |
| A Word file that could not be read for a moment counted as lost: Setup's wording was offered over the agreed one, and lists, Convert and history called the file missing | tests/integration/word-file-fault.test.ts |
| Saved drafts past the newest 200 were left out of the list without a word | generation-list-and-drafts.test.ts, documents/generated/page.test.tsx |
| Somebody who may only read sections got the toolbar, switches and settings with nothing to save them, and a draft in place of the published wording | tests/section-library-browser.test.ts |
| On the page of a template the settings of a signature block or agreement opened for somebody who may only read | tests/template-sections-browser.test.ts |
| While a Word file could not be read, Generate documents said it was never imported, and a saved draft opened without that document, so the next save lost its answers | WizardTemplateStep.test.tsx, wizard-draft-state.test.ts |
| On a phone, going to a question of a document could leave its box under the bar at the foot: the page scrolled for a place of the paper that is hidden there | tests/integration/live-editor-browser.test.ts |
| A document with "[missing section: …]" in its text was refused with a quote of "[missing partial: …]" | finalise-stops.test.ts, missing-sections.test.ts |

## Last repairs before the first install, 26 Dec 2026

| Bug | Pinned by |
|---|---|
| A resolution added to a template that ends with its signature blocks printed under them | order-with-added.invariants.test.ts, tests/integration/added-above-signatures.test.ts |
| Back and Forward showed a draft without its saved words, and the next key said another window had changed it | tests/integration/generate-again-browser.test.ts |
| A window that was behind asked which draft goes on though nothing had been typed in it | use-batch-draft.test.ts, tests/integration/generate-again-browser.test.ts |
| A library section that lost a question set aside everything typed in a saved draft | tests/integration/library-questions.invariants.test.ts |
| In a browser without the Navigation API, Forward was taken for Back and went on further | tests/leaving-by-back-browser.test.ts |
| Log out dropped unsaved words without asking | tests/leaving-by-back-browser.test.ts, ProfileMenu.test.tsx |
| A date to ask for could only be put in a section by typing {{...}} | tests/insert-date-browser.test.ts |
| Nothing said that the name of a numbered section prints as its heading | heading-note.test.ts |
| Opening a draft that had words of its own saved it again, so the window it was being typed in was told another had changed it | same-wording.test.ts, tests/integration/generate-again-browser.test.ts |
| An install that was built before could not build an update that takes a page away: the older build of the public program still named it | tests/scripts/clear-old-build-types.test.ts |
| A build checked the types of the tests too and could run out of the 4 GB Node gives it | tests/scripts/build-types.test.ts |

## Generate documents, feedback of 31 Dec 2026

Each test was seen to fail with its fix taken out.

| Bug | Pinned by |
|---|---|
| A document asked about its directors what another template of the batch asks about them, and counted as not complete until that was answered | setup-list-problems.test.ts, SetupWordPeople.test.tsx |

## Upload BizFile, feedback of 31 Dec 2026

Each test was seen to fail on the code before the fix.

| Bug | Pinned by |
|---|---|
| A BizFile dropped on its drop area was not taken, and the browser opened the file instead | tests/bizfile-upload-browser.test.ts |
| A BizFile chosen before the company was sent without it once the company was picked, and refused with "Choose the company this BizFile is for." | tests/bizfile-upload-browser.test.ts |

## Fields and templates looked at together, 27 Dec 2026

| Bug | Pinned by |
|---|---|
| The first section added with a field of the same name for something else went in without a question; after Undo it asked | tests/own-fields-browser.test.ts, own-fields.invariants.test.ts |
| A copied section that follows the library mixed its fields with those of the template it went to | tests/own-fields-browser.test.ts |
| A pasted {{company.name}} became a web link, printed as raw braces, and the page said "Nothing missing" | pasted-fields.invariants.test.ts, whole-tokens.invariants.test.ts |
| For whom a section prints could not be said when it was added | tests/template-page-truth-browser.test.ts, written-sections.test.ts |
| "Preview PDF" printed the last published version without saying so, and a new template came out blank | tests/template-preview-browser.test.ts, tests/integration/template-sections.test.ts |
| "Preview PDF" printed the wording of any section of the library for somebody who may not read it | tests/integration/template-sections.test.ts |
| A real web link on a field vanished at once, when typing beside it, and when a stored text was read | pasted-fields.invariants.test.ts, whole-tokens.invariants.test.ts |
| An agreement that names a deleted contact, or somebody who left office, refused every save, and its letter left the contact out without a word | tests/integration/agreement-people.test.ts, tests/integration/agreement-replace-browser.test.ts |
| A longer table above a table with one row for each person printed as one table with it | join-repeated-tables.test.ts |
| A signature block showed "Role" as a blank to fill where empty details print nothing | live-people-editing.test.ts |
| A draft agreement whose stored people were no lists could not be saved | tests/integration/agreement-people.test.ts, stored-agreement-people.test.ts |
| In Word, a line that ends in a line break was stretched over the page in a justified paragraph | src/lib/docx/letter-print.test.ts |
| The letterhead of the Word file was in the font of the text, not in its own | src/server/generation/render-document-docx.test.ts, build-docx.test.ts |
| "Prepare for signing" was pressed flat by the message under it, and old messages stayed after Save draft | tests/integration/agreement-messages-browser.test.ts |
| An agreement's page named empty details by their code ("director.role") | generate-letter-action.test.ts, is-unknown-field.test.ts, tests/integration/agreement-people.test.ts |
| "Reference to" listed a numbered resolution twice when it prints for each person, and Publish said nothing of a field nobody knows | tests/template-insert-publish-browser.test.ts, unknown-fields-note.test.ts |
| Somebody replaced in an agreement stayed in its letter, switched off | set-listed-people.test.ts, tests/integration/agreement-people.test.ts |
| A draft printed {{director.role}} under the signature of somebody without a post | src/lib/live-doc/blank-role.test.ts |
| A section put into a list was called missing, and "Preview PDF" opened a tab with {"error": …} | tests/library-in-text-browser.test.ts, tests/template-preview-browser.test.ts, src/components/editor/library-links.invariants.test.ts |
| A main button that is switched off grew darker under the mouse | tests/switched-off-buttons-browser.test.ts |
| The boxes of a contact search stood beside those of the list above them | tests/integration/agreement-form-browser.test.ts |

## Dependency audit, 30 Dec 2026

| Bug | Pinned by |
|---|---|
| A document with marks nested thousands deep could be saved, and then the check for references to missing sections failed on it (domutils 4.0.2) | find-dead-refs.test.ts |
