# Code map: automations

prisma/schema/automation.prisma — The automation tables and enums (triggers, steps, events, runs, step runs).
src/lib/automations/automation-run-scope.ts — The async scope that carries the current automation run id through a step.
src/lib/automations/current-automation-run.ts — Returns the automation run id the code runs inside, or null outside a step.
src/lib/automations/run-in-automation-scope.ts — Runs a function inside an automation run scope.
src/lib/automations/score-instruction-limits.ts — The prefix and longest length of the Score instruction.
src/lib/backup/restore/pause-automations-after-restore.ts — Pauses automations and closes their open events and steps after a restore.
src/lib/ctx/automation-owner-store.ts — Private map from an automation step ctx to its owner, automation and run.
src/lib/ctx/make-automation-ctx.ts — Builds the system ctx an automation step runs as, with its owner recorded.
src/lib/jobs/jobs/automations-run.ts — Matches automation events and runs due steps for each active workspace every minute.
src/lib/workspace/load-active-member-role-id.ts — Returns the role of an active workspace member, or null when not a member.
src/server/automations/actions/action-adapters.ts — Maps each automation action type to its adapter.
src/server/automations/actions/action-adapter.ts — Types for an action adapter's input and output.
src/server/automations/actions/action-permissions.ts — The permissions the automation owner must hold for each action.
src/server/automations/actions/action-produces.test.ts — Static loop guard: no action produces something a trigger listens for.
src/server/automations/actions/action-produces.ts — What each action can create and what starts each trigger, for the loop guard.
src/server/automations/actions/ai-review/ai-review-config-schema.ts — The settings of an AI review step.
src/server/automations/actions/ai-review/ai-review-constants.ts — The time limit of one AI review call.
src/server/automations/actions/ai-review/ai-review-reply-schema.ts — The schema for the AI reply, with Oakcloud's limits.
src/server/automations/actions/ai-review/answers-for-review.test.ts — Checks that ID numbers never reach the AI review unmasked.
src/server/automations/actions/ai-review/answers-for-review.ts — The answers an AI review may see, with ID numbers masked and layout dropped.
src/server/automations/actions/ai-review/build-ai-review-messages.test.ts — Checks the AI review prompt carries no ID number.
src/server/automations/actions/ai-review/build-ai-review-messages.ts — Builds the system and user messages for an AI review.
src/server/automations/actions/ai-review/merge-ai-review.test.ts — Checks the review writer: the list column, the round trip and re-runs after a resolve.
src/server/automations/actions/ai-review/merge-ai-review.ts — Merges a finished review into the stored one and computes the list column.
src/server/automations/actions/ai-review/normalize-ai-review-sections.ts — Keeps the review sections the response page shows, in their stored shape.
src/server/automations/actions/ai-review/parse-ai-review-reply.test.ts — Checks the AI reply limits and parsing.
src/server/automations/actions/ai-review/parse-ai-review-reply.ts — Reads the AI reply and checks it against Oakcloud's limits.
src/server/automations/actions/ai-review/run-ai-review-step.ts — Runs the AI review step for one response.
src/server/automations/actions/ai-review/shown-value.ts — Shows one stored answer as text, with ID numbers as masks only.
src/server/automations/actions/ai-review/stored-review-is-final.test.ts — Checks that a finished review of the same step run is not reviewed again.
src/server/automations/actions/ai-review/stored-review-is-final.ts — Tells whether a response already holds a finished review for this step run.
src/server/automations/actions/ai-review/warning-signature.ts — The signature of a review's finding, used to tell whether a warning was resolved.
src/server/automations/actions/ai-review/within-ai-time-limit.ts — Stops waiting for an AI call after the time limit.
src/server/automations/actions/ai-review/without-data-text.ts — A stored answer with every image or file data string replaced by "Provided".
src/server/automations/actions/ai-review/write-ai-review.ts — Stores a finished review on the response; a failed one leaves the warning column as it was.
src/server/automations/actions/ai-review/write-given-up-ai-review.ts — Writes a failed review when an AI review step goes to a person.
src/server/automations/actions/check-loop-guard.ts — Refuses to run when an action could create something a trigger listens for.
src/server/automations/automation-kinds.ts — The trigger and action type names, matching the schema enums.
src/server/automations/events/automation-event-key.ts — Builds the unique key of one event occurrence.
src/server/automations/events/count-listening-automations.ts — Counts the enabled automations that listen for a trigger.
src/server/automations/events/emit-automation-event.test.ts — Checks events are written only for listeners, once per key, and tagged inside a run scope.
src/server/automations/events/emit-automation-event.ts — Writes one automation event row in a trigger's transaction when a listener exists.
src/server/automations/facts/fact-value.test.ts — Checks that facts keep ID numbers as masks only.
src/server/automations/facts/fact-value.ts — One stored answer as a condition fact, with ID numbers as masks only.
src/server/automations/facts/load-envelope-facts.ts — Loads the condition facts of a completed envelope.
src/server/automations/facts/load-form-submission-facts.ts — Loads the condition facts of a form response.
src/server/automations/loop-guard.test.ts — Runtime loop guard: events written inside a run never start a run.
src/server/automations/no-client-send.test.ts — Checks that automation code never imports a function that sends to a client.
src/server/automations/run/assert-owner-may-run.ts — Refuses a step when its owner is gone or lacks a permission the step needs.
src/server/automations/run/automation-may-run-for-event.test.ts — Checks the off-by-default rule over timestamps.
src/server/automations/run/automation-may-run-for-event.ts — True when an event happened after the automation was turned on.
src/server/automations/run/automation-run-constants.ts — Retry, lease and batch limits for the automation runner.
src/server/automations/run/automations-run-detail.test.ts — Checks the job's result line.
src/server/automations/run/automations-run-detail.ts — The job's one-line result in plain words.
src/server/automations/run/claim-automation-events.ts — Takes due events for one worker, with a lease.
src/server/automations/run/claim-step-runs.ts — Takes due step runs whose earlier steps succeeded, with a lease.
src/server/automations/run/classify-step-error.ts — Sorts a step error into permanent (needs a person) or retryable.
src/server/automations/run/effect-key.ts — The seed for a step's outside effects, from its workspace, run and position.
src/server/automations/run/evaluate-automation-conditions.test.ts — Checks the condition evaluator fails closed.
src/server/automations/run/evaluate-automation-conditions.ts — Checks an automation's conditions against a run's facts.
src/server/automations/run/find-due-step-ids.ts — The steps that can run now, never of a dismissed run or a paused automation.
src/server/automations/run/id-for-effect.ts — A deterministic id for one outside effect, from its effect key and a label.
src/server/automations/run/later-of-now.ts — The later of the job's clock and the present, for leases and backoffs.
src/server/automations/run/is-takeable-step.ts — In-memory check of which step runs a worker may take.
src/server/automations/run/mark-step-needs-attention.ts — Sends a held step to Needs attention, with an audit entry.
src/server/automations/run/match-automation-event.ts — Turns one claimed event into runs; a re-run event runs only the AI review step.
src/server/automations/run/owner-cannot-run-error.ts — The error for an automation whose owner can no longer run it.
src/server/automations/run/pause-automation-for-owner.ts — Pauses an enabled automation with a plain reason and an audit entry.
src/server/automations/run/plan-event-runs.test.ts — Checks what an event does: the loop guard, the conditions and off-by-default.
src/server/automations/run/plan-event-runs.ts — Decides which automations run for one event.
src/server/automations/run/read-run-definition.ts — Reads one step's config from a run's stored snapshot.
src/server/automations/run/record-event-failure.ts — Puts a failed event back to wait, or skips it after its last try.
src/server/automations/run/record-step-failure.test.ts — Checks the text of a step that used every try.
src/server/automations/run/record-step-failure.ts — Records a failed step try: retry later, or send to Needs attention.
src/server/automations/run/record-step-success.ts — Records a successful step under its claim and refreshes the run.
src/server/automations/run/refresh-run-status.ts — Sets a run's status from its steps.
src/server/automations/run/release-step.ts — Gives a step back to wait when its automation is paused.
src/server/automations/run/run-claimed-step.ts — Runs one claimed step for the automation's owner and records the outcome.
src/server/automations/run/run-id-for-event.ts — The deterministic run id for one event and one automation.
src/server/automations/run/run-status-from-steps.ts — A run's status from its steps: dismissed first, then needs attention, done or running.
src/server/automations/run/run-workspace-automations.ts — One pass for one workspace: match the due events, then run the due steps.
src/server/automations/run/send-worn-out-events-to-skipped.ts — Skips events whose last try was lost.
src/server/automations/run/send-worn-out-steps-to-attention.ts — Sends steps whose last try was lost to Needs attention.
src/server/automations/run/skip-automation-event.ts — Gives up on a claimed event, with an audit entry.
src/server/automations/run/step-backoff-ms.ts — The wait before a step's next try: one minute, doubling, capped at an hour.
src/server/automations/run/step-claim-fields.ts — The fields a worker writes when it takes a step.
src/server/automations/run/step-failure-outcome.ts — What a failed step try does: wait, or go to Needs attention.
src/server/automations/run/step-outcome.ts — The result of one pass over a claimed step.
src/server/automations/run/step-policy.test.ts — Checks the retry waits, the give-up rule and error classification.
src/server/automations/run/step-state.invariants.test.ts — Property test: a step makes at most one outside effect, whatever the workers do.
src/server/automations/run/takeable-event-where.ts — The database filter for events a worker may take.
src/server/automations/run/takeable-step-where.test.ts — Checks the step filter and the in-memory check agree.
src/server/automations/run/takeable-step-where.ts — The database filter for step runs a worker may take.
src/server/automations/run/to-step-outcome.ts — Maps the needs-attention write to a step outcome.
src/server/forms/find-id-number-match.ts — The hash of the answer to the question mapped to the contact's ID number.
src/server/forms/has-unresolved-ai-warning.test.ts — Checks the unresolved-warning rule against Oakcloud's.
src/server/forms/has-unresolved-ai-warning.ts — The one rule for whether a response still has an AI warning to look at.
tests/integration/automation-claims.test.ts — Integration test: two claims never take the same step, and an expired lease is taken over once.
tests/integration/automation-due-steps.test.ts — Integration property test: the due-step SQL agrees with the in-memory rule.
prisma/migrations/20261221090000_automations/migration.sql — Adds the automation tables, their enums and the AUTOMATION source kinds (additive only).
tests/integration/automation-events.test.ts — Integration test: trigger call sites write one event, only when an automation listens, and nothing else.
tests/integration/automation-restore.test.ts — Integration test: a restore brings back the automation rows, paused, with open work closed.
tests/integration/automation-permissions-migration.test.ts — Integration test: the migrations give existing system roles the permissions added after the first installs.
tests/integration/automation-ai-review.test.ts — Integration test: a failed AI review is asked again on retry, a completed one is not.
tests/integration/automation-run.test.ts — Integration test: one runner pass matches an event and runs its AI review; events written by automations are skipped.
tests/integration/automation-recovery.test.ts — Integration test: throws, slow calls, lost workers, paused and ownerless automations, unwritable rows, the job time budget and gone responses.
tests/integration/automation-across-an-update.test.ts — Integration test: a document step under way when the program is replaced, at each place it can be, makes its document once.
tests/integration/automation-review-fence.test.ts — Integration test: a step closed while the AI answers writes no review.
tests/integration/automation-times.test.ts — Integration test: no run or step finishes before it started.
tests/integration/automation-leases.test.ts — Integration test: leases count from the present, and a worn-out step that cannot be closed does not stop the pass.
tests/integration/automation-job.test.ts — Integration test: the job shares one time budget and reads the clock again for each workspace.
tests/integration/automation-form-purge.test.ts — Integration test: a form an automation names can still be purged.
tests/integration/helpers/make-automation.ts — Makes a made-up automation for a test workspace.
tests/integration/helpers/make-claimed-step.ts — Makes an AI review step already held by a worker.
scripts/e2e/flows/f16-automation-ai-review.mjs — Flow 16: create and turn on an AI review automation, submit the public form, run the job with a made-up reply, resolve the warning.
scripts/e2e/lib/run-automations-once.ts — Helper for flows 16 to 19, run with tsx.
src/app/(staff)/automations/[id]/page.tsx — The builder for one automation.
src/app/(staff)/automations/[id]/runs/page.tsx — The run history of one automation, with outcome and date filters, 50 a page.
src/app/(staff)/automations/[id]/runs/page.test.tsx — The run history links a response only for a member with forms:read.
src/app/(staff)/automations/_components/AddStepChips.tsx — The buttons that add a step; one that does not suit the trigger cannot be pressed.
src/app/(staff)/automations/_components/AiReviewStepFields.tsx — The settings of an AI review step.
src/app/(staff)/automations/_components/ArchiveAutomationButton.tsx — Archives an automation after a second click.
src/app/(staff)/automations/_components/AutomationBuilder.tsx — The builder: When, Only if, Then, what it will do, and Save, Test, Turn on, Pause and Archive.
src/app/(staff)/automations/_components/AutomationCard.tsx — One automation on the list: name, trigger, steps, status and runs needing attention.
src/app/(staff)/automations/_components/AutomationConditionRow.tsx — One condition of the Only if card: question, test and value.
src/app/(staff)/automations/_components/AutomationFilterChips.tsx — The list's filters, as links so each one can be shared and reloaded (?show=...).
src/app/(staff)/automations/_components/ConditionsCard.tsx — The Only if card: groups of conditions.
src/app/(staff)/automations/_components/DismissStepButton.tsx — Dismisses a step with a note saying why.
src/app/(staff)/automations/_components/DryRunResultView.tsx — The outcome of a test on one response.
src/app/(staff)/automations/_components/EnableAutomationButton.tsx — The Turn on button, with every reason it cannot be turned on.
src/app/(staff)/automations/_components/NewAutomationButton.tsx — The New automation button and its three-question dialog.
src/app/(staff)/automations/_components/NewAutomationForm.tsx — The three questions of a new automation: trigger, form and name.
src/app/(staff)/automations/_components/PauseAutomationButton.tsx — Pauses an automation that is on.
src/app/(staff)/automations/_components/RetryStepButton.tsx — Puts a step that needs attention back in the queue.
src/app/(staff)/automations/_components/RunFactsCard.tsx — What a run was about: trigger, response, who caused it and the facts matched on.
src/app/(staff)/automations/_components/RunTimeline.test.tsx — The run timeline shows each step state in words, with buttons only where allowed.
src/app/(staff)/automations/_components/RetryStepButton.test.tsx — Retry sends a confirmation only after the server has asked for one.
src/app/(staff)/automations/_components/RunTimeline.tsx — The steps of one run in order.
src/app/(staff)/automations/_components/RunsFilterForm.tsx — The run history's filters, as a plain GET form so the filtered page can be shared and reloaded.
src/app/(staff)/automations/_components/RunsTable.tsx — The run history table with a link to each response.
src/app/(staff)/automations/_components/SaveAutomationButton.tsx — Saves the builder's draft.
src/app/(staff)/automations/_components/StepRunRow.tsx — One step on the run timeline, with Retry and Dismiss when it needs attention.
src/app/(staff)/automations/_components/StepsCard.tsx — The Then card: the steps in order with their settings.
src/app/(staff)/automations/_components/TestOnRecentEvent.tsx — Tests the saved automation on one recent response.
src/app/(staff)/automations/_components/TriggerCard.tsx — The When card: trigger and form.
src/app/(staff)/automations/_components/WhatThisWillDo.test.tsx — The What this will do panel lists its sentences in order as plain text.
src/app/(staff)/automations/_components/WhatThisWillDo.tsx — The What this will do panel: one plain sentence per part.
src/app/(staff)/automations/_lib/draft-payload.ts — The draft as one JSON string for the save action (the server checks it again, field by field).
src/app/(staff)/automations/_lib/draft-sentences.ts — The "What this will do" sentences for a draft, built from what is on screen (not what was saved).
src/app/(staff)/automations/_lib/draft-state.ts — The types of the builder's draft.
src/app/(staff)/automations/_lib/edit-conditions.ts — One edit to the "Only if" conditions.
src/app/(staff)/automations/_lib/edit-steps.ts — One edit to the steps.
src/app/(staff)/automations/_lib/edit-steps.test.ts — Test: "the task from step N" follows its step on move and remove.
src/app/(staff)/automations/_lib/group-sentence.ts — One group of conditions in words.
src/app/(staff)/automations/_lib/initial-draft.ts — The draft a saved automation starts from.
src/app/(staff)/automations/_lib/revalidate-automations.ts — Refreshes the automation pages after a change.
src/app/(staff)/automations/_lib/step-state-text.ts — The plain words and colour for one step's state on the run timeline.
src/app/(staff)/automations/_lib/trigger-sentence.ts — The trigger as a short line for a card.
src/app/(staff)/automations/actions/archive-automation-action.ts — Archives an automation.
src/app/(staff)/automations/actions/create-automation-action.ts — Starts a new automation as a draft.
src/app/(staff)/automations/actions/dismiss-step-action.ts — Dismisses a step that needs attention, with the note saying why.
src/app/(staff)/automations/actions/enable-automation-action.ts — Turns an automation on.
src/app/(staff)/automations/actions/pause-automation-action.ts — Pauses an automation that is on.
src/app/(staff)/automations/actions/rerun-ai-review-action.ts — Asks the form's AI review automation for a fresh review of one response.
src/app/(staff)/automations/actions/retry-step-action.test.ts — The Retry action passes the confirmation on and tells the screen when one is needed.
src/app/(staff)/automations/actions/retry-step-action.ts — Puts a step that needs attention back in the queue.
src/app/(staff)/automations/actions/save-automation-action.ts — Saves the whole draft of one automation.
src/app/(staff)/automations/actions/test-on-event-action.ts — Tests the saved automation on one recent response.
src/app/(staff)/automations/page.tsx — The automations list with filters and New automation.
src/app/(staff)/automations/runs/[runId]/page.tsx — One run: facts, steps and history (says when only the newest entries show).
src/app/(staff)/documents/forms/[id]/_components/FormAutomationsCard.tsx — The automations for this form, on the form page.
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/RerunAiReviewButton.tsx — Asks the form's AI review automation to review this response again.
src/app/(staff)/documents/forms/[id]/responses/[rid]/_components/ResponseRunsCard.tsx — Runs for this response, with the Re-run AI review button.
src/server/automations/ai-review-rival-message.ts — The plain sentence for a second AI review on one form (DECISIONS 19).
src/server/automations/archive-automation.ts — Archives an automation; its history stays.
src/server/automations/assert-live-form.ts — The form exists and is not in the recycle bin.
src/server/automations/automation-conditions-schema.ts — The stored Only if conditions, in the shape the runner reads.
src/server/automations/automation-conditions.roundtrip.test.ts — The builder saves conditions in the shape the runner reads.
src/server/automations/automation-labels.test.ts — Every action and trigger has its plain words, so no raw code can reach a screen.
src/server/automations/automation-labels.ts — Plain words for the automation screens and messages.
src/server/automations/check-step-drafts.test.ts — Saved steps are checked: available, fit the trigger, valid settings, one AI review.
src/server/automations/check-step-drafts.ts — Checks the steps a builder saved.
src/server/automations/count-runs-needing-attention.ts — The number of runs waiting for a person, for the nav badge.
src/server/automations/create-automation.ts — Starts a new automation as a draft.
src/server/automations/describe-rule.ts — The plain sentence for one condition.
src/server/automations/dismiss-step-run.ts — Dismisses a step that needs attention, with a note (DECISIONS 18).
src/server/automations/dry-run-automation.ts — Tests an automation on one response without writing anything.
src/server/automations/enable-automation.ts — Turns an automation on for the person who turns it on, who becomes its owner (a run acts as that person).
src/server/automations/enable-refused-error.ts — Turning an automation on was refused.
src/server/automations/needs-score-retry-confirm.ts — Whether a Retry could start a second Score job (Hand to Score in RESTORED state, or first possible try over 24 hours ago with any last error).
src/server/automations/fact-display-value.ts — One fact as the text shown on the run detail.
src/server/automations/find-ai-review-automation.ts — The enabled automation that runs AI review on a form's responses, if any.
src/server/automations/find-enable-problems.ts — Every reason an automation cannot be turned on yet, as plain sentences (an empty list means it can be).
src/server/automations/find-enabled-ai-review-rival.ts — Another enabled automation with an AI review on the same form.
src/server/automations/get-automation-run.ts — One run for its detail page, with masked facts, steps and history.
src/server/automations/load-prepared-open.ts — What is still open in the documents an automation run prepared
src/server/automations/load-prepared-from.ts — Which newer text of its template a run's documents were made from, in words
src/server/automations/get-automation.ts — One automation for its builder page, archived ones included (they are shown read-only).
src/server/automations/list-automation-runs.ts — The run history of one automation, with outcome and date filters, a page when asked.
src/server/automations/runs-where.ts — The run history filter shared by the list and its count
src/server/automations/count-automation-runs.ts — How many runs the history lists for the same filters
src/server/automations/run-history-limit.ts — How many history entries one run page shows
src/server/automations/list-automations.ts — The automations for the list and the form page card.
src/server/automations/list-form-choices.ts — The forms an automation can be for (not in the recycle bin), by name.
src/server/automations/list-form-questions.ts — The questions of a form, for the "Only if" picker.
src/server/automations/list-recent-responses.ts — A form's recent responses for the test picker, with ID numbers masked in names.
src/server/automations/list-response-runs.ts — The runs made for one form response, newest first (at most 20), for the response page.
src/server/automations/load-automation.ts — The automation row in this workspace.
src/server/automations/lock-form-automations.ts — Queues the saves and turn-ons of one form's automations (an advisory lock) until the transaction ends.
src/server/automations/needs-attention-where.ts — The runs that need a person.
src/server/automations/opening-sentence.ts — The opening sentence of what an automation does.
src/server/automations/parse-automation-conditions.ts — Checks the conditions a builder saved.
src/server/automations/parse-step-config.ts — The settings a step is saved with, checked for its action type.
src/server/automations/pause-automation.ts — Pauses an automation that is on.
src/server/automations/problems-for-ai-connector.ts — Problems with the AI connector an AI review needs.
src/server/automations/problems-for-conditions.ts — Problems with the "Only if" conditions.
src/server/automations/problems-for-form.ts — Problems with the trigger and the form.
src/server/automations/problems-for-permissions.ts — Problems when the person turning it on lacks a permission one of the steps needs (the owner is checked again at each run).
src/server/automations/problems-for-steps.ts — Problems with the steps for turning on.
src/server/automations/read-automation-steps.ts — The steps of one automation in order.
src/server/automations/rerun-ai-review.ts — Asks for a fresh AI review of one response.
src/server/automations/retry-step-run.ts — Puts a step that needs attention back in the queue.
src/server/automations/retry-needs-confirm-error.ts — A Retry that waits for the person to confirm it.
src/server/automations/rule-results.ts — Each condition on its own, true or false for one response, in the order the builder lists them.
src/server/automations/run-facts-view.test.ts — Run facts are shown as plain rows.
src/server/automations/run-facts-view.ts — The condition facts of a run as plain rows for the run detail.
src/server/automations/run-outcome.test.ts — Each run status has its plain words.
src/server/automations/run-outcome.ts — The plain-words outcome of a run, for the run history and the run detail.
src/server/automations/run/release-step.test.ts — A step given back waits from the present time.
src/server/automations/run/run-status-from-steps.test.ts — A run's status follows its steps, dismissed first.
src/server/automations/schemas.ts — The input schemas of the automation screens.
src/server/automations/skip-reason-of.ts — The run's skip reason, read from its stored definition (null when there is none).
src/server/automations/step-sentence.ts — One sentence per step, in its own words.
src/server/automations/update-automation.ts — Saves an automation's whole draft (trigger, form, name, conditions and steps).
src/server/automations/what-this-will-do.test.ts — The plain-words description of an automation.
src/server/automations/what-this-will-do.ts — One plain sentence per part of an automation.
tests/integration/automation-builder.test.ts — Create, save, turn on, pause and archive.
tests/integration/automation-choose-company.test.ts — Tests who Choose company refuses and when, and finding any company.
tests/integration/automation-document-access.test.ts — Tests what document and task steps may read, how answers are worded and what is refused.
tests/integration/automation-dry-run.test.ts — Testing an automation on a recent response.
tests/integration/automation-enable-problems.test.ts — Each reason an automation cannot be turned on, in plain words, and that a ready one has none.
tests/integration/automation-reads.test.ts — The list, detail and run history reads.
tests/integration/automation-rerun.test.ts — Re-running AI review on a response, and the one-AI-review-per-form rule (DECISIONS 13 and 19).
tests/integration/automation-step-actions.test.ts — Retry, dismiss, and what the runner does with a step after its automation is archived.
tests/integration/helpers/make-builder-fixture.ts — A workspace, form, member and AI connector for the builder tests.
tests/integration/helpers/make-run-with-steps.ts — A made-up run of an ENABLED automation for one response, with its steps in the given states.
src/server/automations/is-ai-review-on.ts — Whether an automation reviews each new response to a form, for a reader of forms.
src/server/automations/turn-on-form-ai-review.ts — Makes and turns on the AI review automation of one form (DECISIONS 10).
src/server/automations/turn-on-in-transaction.ts — Writes the turn-on of one automation inside the caller's transaction: lock, one-review check, start time and audit.
src/app/(staff)/automations/actions/turn-on-ai-review-action.ts — Turns on AI review for one form.
src/app/(staff)/documents/forms/[id]/_components/TurnOnAiReviewButton.tsx — The one-click Turn on AI review on the form page, with what stops it.
src/app/(staff)/documents/forms/[id]/_components/FormAutomationsCard.test.tsx — The one-click is offered, linked past or left out as the automations allow.
src/app/(staff)/documents/forms/[id]/page.test.tsx — The AI check line says On for a member who cannot read automations.
src/app/(staff)/automations/_lib/apply-trigger-patch.ts — A change of trigger or form to the draft; another form starts with no conditions.
src/app/(staff)/automations/_lib/apply-trigger-patch.test.ts — Changing the form clears the old conditions.
src/app/(staff)/automations/_components/TriggerCard.test.tsx — The saved form is always offered.
src/app/(staff)/automations/_components/AutomationBuilder.test.tsx — The test card when archived or without permission, and an ID number condition.
src/app/(staff)/automations/runs/[runId]/page.test.tsx — The run detail shows the rules, the response link and the review.
src/app/(staff)/automations/loading.tsx — Loading note while the automations list loads.
src/app/(staff)/automations/[id]/loading.tsx — Loading note while one automation loads.
src/app/(staff)/automations/[id]/runs/loading.tsx — Loading note while the run history loads.
src/app/(staff)/automations/runs/[runId]/loading.tsx — Loading note while one run loads.
tests/integration/automation-permissions.test.ts — Form data needs forms:read; each action needs its permission; another workspace finds nothing.
tests/integration/automation-rerun-guard.test.ts — Re-run while running, twice at once, and with conditions not met.
tests/integration/automation-review-fixes.test.ts — Singapore days in run history, conditions checked at save, a masked dismiss note and the form lock.
tests/integration/automation-one-click.test.ts — Turn on AI review for a form: both paths and the refusals.
tests/integration/automation-enable-overlap.test.ts — Two overlapping turn-ons of AI review on one form: only one succeeds.
tests/integration/helpers/add-member.ts — Adds a member with a given role to an existing test workspace.

## Record actions
src/components/ui/group-select-options.ts — Groups neighbouring select options under their heading.
scripts/e2e/flows/f17-automation-records.mjs — End-to-end flow: a records automation links a public response to a demo contact and intake names the automation.
src/app/(staff)/automations/_components/CompanyUpdateStepFields.tsx — Settings of the "Suggest company changes" step: company fields and where each value comes from.
src/app/(staff)/automations/_components/UpdateRecordsStepFields.tsx — Settings of the "Update records from the response" step.
src/app/(staff)/automations/_lib/company-source-text.ts — Label text for each kind of company value source.
src/app/(staff)/automations/_lib/is-real-day.test.ts — Checks that only real calendar days are accepted.
src/app/(staff)/automations/_lib/is-real-day.ts — Tells whether a typed day exists in the calendar.
src/app/(staff)/automations/_lib/split-company-source.ts — Splits a company value source into its kind and value for the editor.
src/app/(staff)/automations/_lib/step-output.ts — The link and label for what a run step made.
src/lib/ctx/assert-automation-ctx.ts — Requires the ctx of a running automation step.
src/server/automations/actions/ai-review/write-ai-review-in-tx.ts — Writes a response's AI review inside a given transaction.
src/server/automations/actions/records/assert-step-authority.ts — Checks a record step runs as an automation with the permissions it needs.
src/server/automations/actions/records/build-new-contact-rows.ts — The rows that propose a new contact for a response that matched nobody.
src/server/automations/actions/records/build-company-update-fields.ts — One proposed row per company field whose new value differs from the record.
src/server/automations/actions/records/company-field-labels.ts — Plain-word label for each company field.
src/server/automations/actions/records/company-source-value.ts — Reads one value from a company source and refuses when values disagree.
src/server/automations/actions/records/create-automation-proposal.ts — Creates the intake item of a record step, with an id derived from the step.
src/server/automations/actions/records/create-field-rows-in-tx.ts — Writes a step's field rows in the caller's transaction, skipping those already there.
src/server/automations/actions/records/find-response-proposal.ts — Finds the intake item of a response.
src/server/automations/actions/records/is-decided-proposal.ts — Tells whether a person has decided an intake item or one of its fields.
src/server/automations/actions/records/live-company-id.ts — Confirms a company still exists.
src/server/automations/actions/records/load-automation-name.ts — Reads the name of an automation.
src/server/automations/actions/records/match-response-contact.ts — Matches contacts to a response by email, ID number or both.
src/server/automations/actions/records/parse-company-source.test.ts — Checks the company value source formats.
src/server/automations/actions/records/parse-company-source.ts — Parses a company value source setting.
src/server/automations/actions/records/read-envelope-field-values.ts — The distinct values signers typed into a named envelope field.
src/server/automations/actions/records/read-placeholder-values.ts — The placeholder values of a signing's generated documents.
src/server/automations/actions/records/record-step-permissions.test.ts — Checks the permissions each record step needs.
src/server/automations/actions/records/record-step-permissions.ts — The permissions the owner needs for a record step, given its settings.
src/server/automations/actions/records/records-config-schemas.ts — The settings of the two record steps.
src/server/automations/actions/records/resolve-run-company.ts — The company of a response, from the one configured source.
src/server/automations/actions/records/run-propose-company-step.ts — The "Suggest company changes" step.
src/server/automations/actions/records/run-update-records-step.ts — The "Update records from the response" step.
src/server/automations/actions/records/validate-company-value.ts — Checks a proposed company value with the company update rules.
src/server/automations/actions/records/write-proposal-fields.ts — Adds field rows to a pending intake item while the step holds its claim.
src/server/automations/assert-no-review-on-the-way.ts — Refuses a second AI review of a response while one is on its way.
src/server/automations/company-from-sentence.ts — The company part of the records step sentence.
src/server/automations/company-update-problems.ts — Why a "Suggest company changes" step cannot be turned on.
src/server/automations/hold-ai-review-needs.ts — Holds the form and AI connector rows while the one-click turns an automation on.
src/server/automations/lock-response-for-review.ts — One lock per response for retry and re-run of its AI review.
src/server/automations/missing-permissions.ts — One plain sentence for each permission a person lacks.
src/server/automations/problems-for-record-steps.ts — The turn-on problems of the record steps.
src/server/automations/records-step-sentence.test.ts — Checks the sentences of the record steps.
src/server/automations/records-step-sentence.ts — What a record step will do, in words.
src/server/automations/run/close-dismissed-run-steps.ts — Closes the held steps of a dismissed run once their lease has ended.
src/server/automations/run/hold-step-claim.ts — Renews a step's claim inside a transaction, or refuses when it is lost or its lease has run out.
src/server/automations/update-records-problems.ts — Why an "Update records from the response" step cannot be turned on.
src/server/forms/read-id-number-match.ts — Reads the ID number hash a response stored.
src/server/forms/responses/to-submission-row-review.test.ts — Checks the AI review status of a response list row.
src/server/forms/to-target-value.ts — Turns an answer into the number or yes/no a mapped field takes.
src/server/forms/without-id-number-match.ts — A response's metadata without the ID number hash.
scripts/migration/migrate/rules/shape-form-submission-rows.ts — Gives an imported response the ID number hash a submit would store.
src/server/intake/appliers/apply-new-contact.ts — Creates the contact a person accepted and links the intake item to it.
src/server/intake/appliers/build-new-contact-input.ts — Builds the new contact from the accepted fields.
src/server/intake/appliers/new-contact-applier.ts — Applies a proposed new contact.
src/server/intake/appliers/new-contact-field-keys.ts — The field keys of a proposed new contact.
src/server/intake/assert-auto-apply-allowed.test.ts — Property test: only allowlisted blank fields of the run's own item are written automatically.
src/server/intake/assert-auto-apply-allowed.ts — The one gate for an automatic record write.
src/server/intake/assert-not-being-filled-in.ts — Refuses a person's decision while an automation step is writing the item.
src/server/intake/auto-apply-keys.test.ts — Checks the automatic-write allowlist.
src/server/intake/auto-apply-keys.ts — The fields an automation may fill in by itself.
src/server/intake/auto-apply-proposal.ts — Fills the blank allowlisted fields of an intake item.
src/server/intake/claim-auto-apply.ts — Claims the fields an automation is about to write, before it writes any.
src/server/intake/find-contact-ids-by-email.ts — Live contacts with exactly this email.
src/server/intake/has-person-decision.ts — Tells whether a person, not an automation, has decided a field.
src/server/intake/is-known-blank.ts — Tells whether a record value is known to be blank.
src/server/intake/link-proposal-for-automation.ts — Links an intake item to a contact and company for an automation step.
src/server/intake/owned-sides.ts — Which sides of an intake item an automation step may fill in.
src/server/intake/read-auto-apply-marks.ts — Reads which fields an automation claimed or wrote on an item.
src/server/intake/read-link-marker.ts — Reads which step linked an intake item.
src/server/intake/read-linked-automation-name.ts — Reads the name of the automation that linked an intake item.
src/server/intake/settle-auto-apply.ts — Marks what an automation wrote, hands back what it did not, and settles the item; does nothing when the claim or a link moved.
src/server/intake/with-auto-apply-marks.ts — An item's changes with the automation's field marks set.
tests/integration/automation-held-steps.test.ts — Integration test: retry against a waiting re-run, and dismiss while a step is held.
tests/integration/automation-records-after-auto.test.ts — Integration test: what a person can do after and during an automatic write.
tests/integration/automation-records-apply.test.ts — Integration test: auto-apply, forbidden fields, retries and the new-contact proposal.
tests/integration/automation-records-company-values.test.ts — Integration test: number and yes/no company fields, and a field a person decided.
tests/integration/automation-records-decided-read.test.ts — Integration test: a field rejected between the read and the write.
tests/integration/automation-records-envelope.test.ts — Integration test: company changes suggested after a signing.
tests/integration/automation-records-links.test.ts — Integration test: whose records may be filled in, by which link the run set.
tests/integration/automation-records-stale-claim.test.ts — Fields left claimed by a step that stopped
tests/integration/automation-records-relink.test.ts — A person changes or clears a link an automation made
tests/integration/automation-records-relink-race.test.ts — An automatic write that lands while a link change is saved
tests/integration/automation-records-lock-order.test.ts — A claim made just before a person's action locks the item
tests/integration/automation-records-fences.test.ts — A step that lost its claim writes nothing; contacts a match leaves out
tests/integration/automation-records-blank-write.test.ts — A value saved just before an automatic write is kept, and the step's hold is inside the write
tests/integration/automation-records-match.test.ts — Integration test: contact and company matching.
tests/integration/automation-records-resume.test.ts — Integration test: a step stopped after its write, and an item made with its rows.
tests/integration/automation-records-runner.test.ts — Integration test: the records step through the runner, and a person accepting a new contact.
tests/integration/automation-records-sources.test.ts — Integration test: signer and placeholder values, and unchanged company values.
tests/integration/automation-records-submit.test.ts — Integration test: the records step from a real submit, matching by ID number.
tests/integration/automation-review-gaps.test.ts — Integration test: the form page AI line, ID-number conditions and another workspace's form.
tests/integration/helpers/claimed-record-step.ts — A claimed record step for tests.
tests/integration/helpers/make-form-proposal.ts — A made-up form intake item.
tests/integration/helpers/make-record-company.ts — A made-up company.
tests/integration/helpers/make-record-contact.ts — A made-up contact with an email.
tests/integration/helpers/records-step-fixture.ts — Set-up shared by the record step tests.
tests/integration/helpers/nationality-item.ts — An intake item with a field an automation may claim
tests/migration/form-submission-id-match.test.ts — Checks the ID number hash of an imported response.
tests/temp-folder-guard.test.ts — Checks that tests which make temporary folders also remove them.

## Documents and tasks

scripts/e2e/flows/f18-automation-documents.mjs — Flow 18: an automation prepares a draft and starts a task from a public response, with "Choose company" on the run page.
src/app/(staff)/automations/_components/ChooseCompanyForStep.tsx — The "Choose company" control on a run step that waits for one.
src/app/(staff)/automations/_components/PlaceholderMappingTable.test.tsx — Tests the fixed text box of the placeholder rows.
src/app/(staff)/automations/_components/PlaceholderMappingTable.tsx — Where each placeholder of the chosen template takes its value from.
src/app/(staff)/automations/_components/PrepareDocumentStepFields.tsx — The settings of a "Prepare a document" step.
src/app/(staff)/automations/_components/StartTaskStepFields.tsx — The settings of a "Start a task" step.
src/app/(staff)/automations/actions/choose-company-action.ts — Server action that gives a waiting step its company.
src/lib/ctx/automation-owner-of.ts — Returns the member an automation step ctx acts for, and refuses any other ctx.
src/lib/db/database-now.ts — The time now by the database clock, used for step leases.
src/server/automations/actions/documents/build-template-values.ts — Turns placeholder sources into the values of one document.
src/server/automations/actions/documents/document-step-schemas.ts — The settings of a "Prepare a document" step.
src/server/automations/actions/documents/find-unmapped-placeholders.test.ts — Checks unmapped placeholders, source parsing and the step sentence.
src/server/automations/actions/documents/find-unmapped-placeholders.ts — Lists the needed placeholders that have no source.
src/server/automations/actions/documents/flag-step-needs-input.ts — Marks a held step as waiting for a company or for another template
src/server/automations/actions/documents/printed-missing-keys.ts — The unanswered values the documents would print; one only a section left out uses does not hold the step up
src/server/automations/actions/documents/lost-resolutions-problem.ts — Why a step may not give resolutions to a template without a place for them
src/server/automations/actions/documents/parse-placeholder-source.ts — Reads a placeholder source text.
src/server/automations/actions/documents/placeholder-source-text.ts — Writes a placeholder source as text.
src/server/automations/actions/documents/placeholder-source.ts — Types and constants of placeholder sources.
src/server/automations/actions/documents/prepare-document-sentence.ts — The "What this will do" sentence of a document step.
src/server/automations/actions/documents/read-answer-texts.ts — A response's answers as text, worded as the response page words them.
src/server/automations/actions/documents/read-batch-items.ts — The items of the batch a step made.
src/server/automations/actions/documents/read-template-needs.ts — Each chosen template's name, needed keys and whether it asks about people.
src/server/automations/actions/documents/resolve-subject-company.ts — The live company a run's subject belongs to.
src/server/automations/actions/documents/run-prepare-document-step.ts — Runs "Prepare a document": one batch of drafts, rendered, never finalised or sent.
src/server/automations/actions/documents/answer-step-templates.ts — A step's answers for its templates as they are now, or why it can't make them
src/server/automations/actions/documents/start-batch-once.ts — Starts a generation batch with the step's own id, once.
src/server/automations/actions/records/contact-name-of-response.ts — The name a proposed new contact may take, never the company's.
src/server/automations/actions/records/proposal-output-kind.ts — Says whether a decided intake item was handled by a person.
src/server/automations/actions/tasks/create-task-once.ts — Creates a task with the step's own id, once.
src/server/automations/actions/tasks/latest-published-version.ts — The newest published version of a pipeline.
src/server/automations/actions/tasks/read-title-values.ts — The values a task title template may use.
src/server/automations/actions/tasks/render-task-title.test.ts — Checks task title rendering and its save check.
src/server/automations/actions/tasks/render-task-title.ts — Fills a task title template.
src/server/automations/actions/tasks/run-start-task-step.ts — Runs "Start a task".
src/server/automations/actions/tasks/start-task-config-schema.ts — The settings of a "Start a task" step.
src/server/automations/actions/tasks/start-task-sentence.test.ts — Checks the sentence of a task step.
src/server/automations/actions/tasks/start-task-sentence.ts — The "What this will do" sentence of a task step.
src/server/automations/actions/tasks/task-title-problem.ts — Says what is wrong with a task title template.
src/server/automations/actions/tasks/title-tokens.ts — The names a task title template may use.
src/server/automations/choose-company-schema.ts — The input of "Choose company".
src/server/automations/facts/load-document-facts.ts — The facts of a finalised document for its trigger.
src/server/automations/list-step-choices.ts — The templates and pipelines the step editors offer.
src/server/automations/problems-for-prepare-document.ts — Why a document step cannot be turned on.
src/server/automations/problems-for-start-task.ts — Why a task step cannot be turned on.
src/server/automations/resume-step-with-company.ts — Puts a step back in the queue with the company a person chose, audited.
src/server/automations/step-names.ts — Types of the template and pipeline names step sentences use.
src/server/generation/created-by-for.test.ts — Checks who a generated document is recorded as made by.
src/server/generation/created-by-for.ts — The person, or the automation's owner, a generated document is made by.
src/server/intake/owned-sides.test.ts — Checks when a contact change stops a step filling in the company.
src/server/intake/settle-claims-of-step.ts — Settles the intake fields a closed step had claimed.
src/server/intake/stopped-step-actor-name.ts — The audit name for settling a stopped step's claim.
tests/integration/automation-documents-runner.test.ts — Document and task steps through the runner, the finalised trigger and the render fence.
tests/integration/automation-prepare-document.test.ts — Prepare a document: draft only, one batch, company choice and enable checks.
tests/integration/automation-records-contact-name.test.ts — New contact naming, the relink note and settling on give-up.
tests/integration/automation-start-task.test.ts — Start a task: one task per step and its enable checks.

## Company created and Hand to Score
src/server/automations/actions/score/hand-to-score-config-schema.ts — The settings of a Hand to Score step: what to hand over and the instruction.
src/server/automations/actions/score/client-act-tools-text.ts — Why Score work is not started while client-contact act tools are on.
src/server/automations/actions/score/hand-to-score-permissions.ts — What the owner must be able to read for the chosen record.
src/server/automations/actions/score/hand-to-score-sentence.ts — The "What this will do" sentence of a Hand to Score step.
src/server/automations/actions/score/nearest-earlier-proposal.ts — The intake item an earlier step of the run made.
src/server/automations/actions/score/resolve-hand-record.ts — The id of the record a Hand to Score step sends.
src/server/automations/actions/score/rethrow-score-failure.ts — Makes Score refusals that a retry cannot fix go to a person at once.
src/server/automations/actions/score/run-hand-to-score-step.ts — Hands one record to Score once per step.
src/server/automations/actions/score/score-kind-for-what.test.ts — Each choice maps to its Score kind and read permission.
src/server/automations/actions/score/score-kind-for-what.ts — The Score trigger kind of each choice.
src/server/automations/actions/score/step-run-at.ts — One step of a run and what it made.
src/server/automations/actions/score/task-step-number-of-what.ts — The step number in a "task from step" choice.
src/server/automations/actions/score/vault-copy-id-of.ts — The vault copy id of a finalised document.
src/server/automations/company-condition-fields.ts — What Only if can check on a new company, with the values and their words.
src/server/automations/facts/load-company-facts.ts — Loads the condition facts of a new company.
src/server/automations/load-score-step-links.ts — The records that a run's Score jobs are on, for the run page.
src/server/automations/problems-for-hand-to-score.ts — Why a Hand to Score step cannot be turned on.
src/app/(staff)/automations/_components/AutomationBuilderCompany.test.tsx — The builder for a new-company automation and its condition field names.
src/app/(staff)/automations/_components/HandToScoreStepFields.tsx — The settings of a Hand to Score step.
src/app/(staff)/automations/_lib/step-output.test.ts — The run line and link of a hand-over to Score.
scripts/e2e/flows/f19-automation-score.mjs — E2E: a new company is handed to a made-up Score and the run links it.
tests/integration/automation-apply-lock.test.ts — Integration test: Apply waits on the locked record, and step leases follow the database clock.
tests/integration/automation-company-created.test.ts — Integration test: a company-created automation from turn-on to run detail.
tests/integration/automation-hand-to-score-kinds.test.ts — Integration test: the intake, task and vault hand-overs, and switched-off triggers.
tests/integration/automation-hand-to-score-guards.test.ts — Integration test: act tools on, a timed-out call, the instruction length, one instruction.
tests/integration/automation-hand-to-score.test.ts — Integration test: one Score job per step, and the trigger checks.
tests/integration/automation-hand-to-score-company.test.ts — Integration test: Choose company for a company hand-over, carried to a later step.
tests/integration/automation-score-retry.test.ts — Integration test: a late Retry of a Score hand-over asks first.
tests/integration/automation-id-answers.test.ts — Integration test: an ID number in a list row reaches no draft or task title.
tests/integration/helpers/set-score-trigger.ts — Sets up a made-up Score trigger for a test workspace.
tests/integration/helpers/make-signing-batch-fixture.ts — What the envelopes of a batch need, all made up: the companies of makeGenerateFixture with an email for each director, somebody who may make envelopes (sender), and templates that ask nothing, some signed and one only to read
scripts/e2e/lib/assert-no-real-score-call.ts — Refuses an e2e job pass that could reach a real Score.
scripts/e2e/lib/fake-score-address.ts — Where the made-up Score of flow 19 listens.
scripts/e2e/lib/run-job-with-fake-score.ts — Runs the automations job once against a made-up Score on this machine.

## Choosing another template for a step
src/server/automations/assert-step-templates-live.ts — Refuses turning an automation on when a template of it went to the recycle bin meanwhile
src/server/automations/choose-template-schema.ts — Input of Choose template
src/server/automations/list-run-template-choices.ts — The templates to choose from, or null without permission
src/server/automations/load-waiting-step.ts — A step that waits for a person's choice, checked
src/server/automations/resume-step-with-template.ts — Choose template: another template for one step whose own is gone
src/server/automations/resume-waiting-step.ts — Keeps the choice with the run, queues the step again and writes the audit row
src/app/(staff)/automations/_components/ChooseTemplateForStep.tsx — The control for it on a run step
src/app/(staff)/automations/actions/choose-template-action.ts — Server action behind it
