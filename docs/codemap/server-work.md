# Server services: work (tasks, pipelines, deadlines, client-services, calendar, catalog, rules)

One line per file: path — what it does. Part of [CODEMAP.md](../CODEMAP.md).

## src/server/calendar
src/server/calendar/add-holiday.ts — Adds a manual holiday
src/server/calendar/create-calendar.ts — Creates a business calendar
src/server/calendar/get-calendar.ts — One calendar with its active holidays, in date order
src/server/calendar/import-public-holidays.ts — Neutral label: the id is not verified as the data.gov.sg MOM holidays dataset
src/server/calendar/list-calendars.ts — Calendars in the workspace, without holidays (use getCalendar for those)
src/server/calendar/load-calendar-dto.ts — Reads a calendar with its active holidays as separate queries (scoped queries cannot include relations)
src/server/calendar/propose-calendar-write.ts — Agent calendar writes never change the calendar: they create a PENDING Proposal for a person with "approve" to apply
src/server/calendar/remove-holiday.ts — Removes a holiday softly (isActive false), so a later import does not bring back a day a person removed
src/server/calendar/schemas.ts — Zod input schemas for the calendar services
src/server/calendar/to-calendar-dto.ts — Maps a business calendar row to its DTO
src/server/calendar/to-calendar-holiday-dto.ts — Holiday as the calendar screens show it: the date is the Singapore calendar day
src/server/calendar/update-calendar.ts — Changes name, weekend days or active flag
src/server/calendar/count-moved-deadlines.ts — Counts the open deadlines of a service whose due date would change under a new plan (read only)
src/server/calendar/preview-weekend-days.ts — How many open deadlines would move if a calendar's weekend days changed (read only)

## src/server/catalog
src/server/catalog/archive-service-family.ts — Archives a family
src/server/catalog/archive-service-variant.ts — Archives a variant
src/server/catalog/attach-variant-rule.ts — Links a deadline rule to a variant with default parameters
src/server/catalog/create-service-family.ts — Creates a service family
src/server/catalog/create-service-variant.ts — Creates a variant inside a live family
src/server/catalog/detach-variant-rule.ts — Detaches a rule from a variant by archiving the link (kept so a later attach can revive it)
src/server/catalog/list-catalog.ts — Families with their variants and live rule links
src/server/catalog/load-rule-links.ts — Live rule links for the given variants, with each rule's code and name
src/server/catalog/load-rule-parameters.ts — Parameter definitions (with labels and required flags) of a rule's published version, or of its latest draft when nothing is published yet
src/server/catalog/parameter-value-matches.ts — Whether a default value fits its parameter definition (type, and the options of an ENUM)
src/server/catalog/parameter-value-matches.test.ts — Tests: a made-up date is refused without throwing
src/server/catalog/propose-catalog-write.ts — Agent catalog writes never change the catalog: they create a PENDING Proposal for a person with "approve" to apply
src/server/catalog/rule-parameter-detail.ts — A rule parameter as a form needs it: the label to show, whether a value is required, and the choices of an ENUM
src/server/catalog/schemas.ts — Zod input schemas for the catalog services
src/server/catalog/to-service-family-dto.ts — Maps a service family row to its DTO
src/server/catalog/to-service-variant-dto.ts — Maps a service variant row to its DTO
src/server/catalog/to-variant-rule-link-dto.ts — Maps a variant-rule link row to its DTO
src/server/catalog/update-service-family.ts — Changes a live service family
src/server/catalog/update-service-variant.ts — Changes a live variant
src/server/catalog/validate-rule-defaults.test.ts — Tests for validateRuleDefaults
src/server/catalog/validate-rule-defaults.ts — Every default must name a parameter of the rule and fit that parameter's type
src/server/catalog/default-display-colour.ts — Shared default family colour

## src/server/client-services
src/server/client-services/as-record.ts — Json columns that hold objects: anything else reads as an empty object
src/server/client-services/assign-service-variant.ts — Starts a client service from a service variant: creates the service and one rule row per variant link
src/server/client-services/build-client-rule-row.ts — Builds the client rule row for a variant rule link
src/server/client-services/build-cycle-periods.test.ts — Tests for buildCyclePeriods
src/server/client-services/build-cycle-periods.ts — Periods of a cadence from the service start, up to horizonEnd
src/server/client-services/build-cycle-plan.ts — Plans the cycles and deadline occurrences a service should have
src/server/client-services/count-services-by-status.ts — Active, Paused and Ended counts, narrowed by search, family and company
src/server/client-services/describe-variant-for-agent.ts — The active variant an agent proposes a service for, with its fee lines and a fingerprint of them
src/server/client-services/end-service.ts — Ends a service on an end date
src/server/client-services/generate-service-cycles.ts — Service: generates the cycles and deadlines of a client service
src/server/client-services/get-services-roster.ts — Services page: one row per live company (or the one picked), one column per active service family, each cell the company's service in that family
src/server/client-services/hash-json.ts — SHA-256 of a JSON value, for evaluation and configuration hashes
src/server/client-services/is-blank.ts — True for undefined, null and blank strings: a parameter with no usable value
src/server/client-services/list-service-sort-keys.ts — The sort keys of every service a status, search, family and company match, for a column sort across pages
src/server/client-services/list-client-services.ts — Every live service of one company, newest start first, each with its rule summaries
src/server/client-services/list-company-level-deadlines.ts — The service drawer's fallback: the client's unlinked open deadlines for an enabled rule of the service, matched like the table
src/server/client-services/find-company-level-occurrences.ts — The open deadlines no service holds, for given companies and rules, earliest first; the one place the fallback is matched
src/server/client-services/load-business-holidays.ts — The active business calendar and its holidays, as Singapore midnights for the date engine
src/server/client-services/load-company-level-next-deadlines.ts — Fallback next deadline for a service with none linked: the earliest unlinked open deadline of its client, matched by enabled rule id
src/server/client-services/load-next-deadline-days.ts — earliest open deadline per service: its own or delivered one, else the client's unlinked deadline for an enabled rule of a running service (marked not linked)
src/server/client-services/load-rule-catalog.ts — Loads the published rule versions that cycle planning needs
src/server/client-services/load-service-rule-summaries.ts — Loads each rule of a service with its applicability and parameter values
src/server/client-services/pause-client-service.ts — Pauses an active service
src/server/client-services/pick-roster-cell.ts — The service that shows in a roster cell when a company has several in one family: the most current status wins
src/server/client-services/propose-service-change.ts — Agent writes never change client data (docs/CONTRACTS.md §4): they create a PENDING Proposal for a person to approve
src/server/client-services/resolve-parameter-values.test.ts — Tests for resolveParameterValues
src/server/client-services/resolve-parameter-values.ts — Precedence per parameter: explicit value, then the variant default, then the definition default
src/server/client-services/resume-client-service.ts — Resumes a paused service
src/server/client-services/schemas.ts — Zod input schemas for the client-services services
src/server/client-services/update-service-parameters.ts — Merges entered parameter values into one rule of a service and re-derives its applicability
src/server/client-services/trigger-deadline-reconcile.ts — Best-effort reconcile after a change that moves deadlines; never throws
src/server/client-services/sync-rule-calculation-state.ts — Marks rules the date engine could not calculate as MISSING_INPUT and heals them when they calculate again
src/server/client-services/reconcile-workspace-deadlines.ts — Reconciles all (or a filtered set of) active services of one workspace as the system, one try/catch per service
src/server/client-services/reconcile-service-deadlines.ts — Re-plans one service's cycles and deadlines from current company facts, calendar and rules and applies the diff
src/server/client-services/attach-missing-service-rules.ts — Gives a service with no rule rows the rows its variant defines (audited)
src/server/client-services/draft-variant-rule-rows.ts — Builds the rule rows a service of a variant starts with, without saving them
src/server/client-services/exclude-matched-from-plan.ts — Removes deadlines the company already holds from a cycle plan
src/server/client-services/exclude-matched-from-plan.test.ts — Plan filtering for deadlines held elsewhere
src/server/client-services/find-company-deadline-matches.ts — Finds service-less company deadlines that are the same filing as planned ones
src/server/client-services/link-company-deadlines-to-service.ts — Names a service as the deliverer of open service-less deadlines (audited)
src/server/client-services/plan-service-deadlines.ts — Builds one service's cycle and deadline plan from company facts, calendar (or trial weekend days) and rule rows (read only)
src/server/client-services/plan-period.ts — Type of a period handed to the cycle plan builder
src/server/client-services/obligation-period-from-cycle.ts — Maps a planned period to the obligation period input of the date engine
src/server/client-services/load-company-period-facts.ts — Loads the company facts the period planner needs (year end, incorporation date, confirmed periods)
src/server/client-services/holiday-coverage-warnings.ts — Warns for years with due dates but no holidays loaded in the business calendar
src/server/client-services/deadline-reconcile-grants.ts — The permission grants a deadline reconcile run needs
src/server/client-services/build-rule-periods.ts — Periods per rule: obligation periods from the company's financial periods, or service cadence periods for rolling rules
src/server/client-services/build-rule-periods.test.ts — Tests for buildRulePeriods
src/server/client-services/apply-cycle-plan-diff.ts — Applies a cycle plan to a service in one transaction: add missing, re-date open, cancel dropped; audits only on change
src/server/client-services/end-service-in-tx.ts — Ends a service and cancels its later open deadlines inside the caller's transaction (used by endService and terminateAgreement).

## src/server/deadlines
src/server/deadlines/assemble-deadline-rows.ts — Adds company, service, cycle and owner names to occurrence rows
src/server/deadlines/assign-deadline-owner.ts — Sets the monitoring owner of an occurrence
src/server/deadlines/build-deadline-where.ts — Owner means monitoringOwnerId, or the company owner when none is set; ownerId=none means neither
src/server/deadlines/close-deadline.ts — Closes an open deadline; records a client or outside-firm filer in the proof note
src/server/deadlines/count-overdue-deadlines.ts — Open deadlines due before today (Singapore)
src/server/deadlines/deadline-timing.test.ts — Tests for deadlineTiming
src/server/deadlines/deadline-timing.ts — Timing of an open deadline against today's Singapore day key
src/server/deadlines/find-deadline-or-throw.ts — Loads a deadline or throws NotFoundError
src/server/deadlines/get-deadline-calendar.ts — Calendar view: one entry per due day in the range
src/server/deadlines/get-deadline-matrix.ts — Matrix view: clients down, filing types across
src/server/deadlines/get-deadline-workload.ts — Workload view: open deadlines per owner per week (weeks start Monday, Singapore days)
src/server/deadlines/get-deadline.ts — One occurrence with its names, timing and the proof file when it was closed with one
src/server/deadlines/group-deadline-calendar.ts — One entry per due day, earliest first
src/server/deadlines/group-deadline-matrix.ts — Groups deadlines into matrix rows and cells
src/server/deadlines/group-deadline-workload.ts — Open deadlines per owner per week
src/server/deadlines/list-deadlines.ts — Table view: one page of occurrences, open ones first, then earliest due
src/server/deadlines/load-deadline-rows-in-range.ts — Rows for the matrix, calendar and workload views
src/server/deadlines/load-linked-tasks.ts — The open task (not completed or cancelled) linked to each deadline, with its current stage, so a list can show progress
src/server/deadlines/matrix-cell-status.ts — Overdue, due soon or upcoming status of a matrix cell
src/server/deadlines/monday-of.test.ts — Tests for mondayOf
src/server/deadlines/monday-of.ts — The Monday on or before a "YYYY-MM-DD" day, as "YYYY-MM-DD"
src/server/deadlines/reopen-deadline.ts — Reopens a completed or waived deadline and clears its proof and waiver fields
src/server/deadlines/schemas.ts — Zod input schemas and status lists for the deadline services
src/server/deadlines/set-deadline-responsibility.ts — Records who files this deadline
src/server/deadlines/unique-values.ts — Distinct non-null strings, in first-seen order
src/server/deadlines/waive-deadline.ts — Waives an open deadline with a reason
src/server/deadlines/proof-file-rules.ts — Allowed proof file types and the size limit
src/server/deadlines/load-open-deadline-rows.ts — All open deadlines without date bounds, for the workload view
src/server/deadlines/load-deadline-matrix-rows.ts — Matrix rows: open deadlines plus the latest completed one per client and filing type
src/server/deadlines/discard-proof-file.ts — Removes a proof file left behind by a failed close
src/server/deadlines/close-deadline-with-proof.ts — Checks permission and status, stores the proof file, then closes the deadline; removes the file on failure
src/server/deadlines/assert-proof-file-record-allowed.ts — Checks a stored file may serve as proof (uploader, type, not used elsewhere)
src/server/deadlines/assert-proof-file-allowed.ts — Checks an uploaded proof file is non-empty, small enough and an allowed type
src/server/deadlines/group-deadline-workload.test.ts — Sort tests, and the No owner lane label

## src/server/pipelines
src/server/pipelines/ad-hoc-pipeline-name.ts — Holds tasks started by hand, without a pipeline
src/server/pipelines/add-pipeline-stage.ts — Appends a stage to a draft version
src/server/pipelines/assert-branches-valid.ts — Throws a ValidationError when stage branches are invalid
src/server/pipelines/copy-version-stages.ts — Copies the stages of one version into another
src/server/pipelines/create-pipeline-draft.ts — Opens a new draft version
src/server/pipelines/create-pipeline.ts — Creates a pipeline with an empty draft version 1
src/server/pipelines/get-pipelines-health.ts — Health of many pipelines in a fixed number of queries: open tasks, overdue tasks, and per-stage numbers of each
src/server/pipelines/list-live-stages.ts — The stages of several pipeline versions in one query, in order, keyed by version id
src/server/pipelines/get-pipeline.ts — One pipeline with every version (newest first) and the stages of each version in order
src/server/pipelines/json-object.ts — Json input for a settings object (never null)
src/server/pipelines/list-pipelines.ts — Lists live pipelines with their live (latest published) version and whether a draft is open
src/server/pipelines/pipeline-health-math.test.ts — Tests for computePipelineHealth
src/server/pipelines/pipeline-health-math.ts — Pure math for pipeline health: stage times and bottlenecks (each task counted at its current stage)
src/server/pipelines/propose-pipeline-change.ts — Agent writes never change pipelines directly: they create a PENDING Proposal for a person to approve
src/server/pipelines/publish-pipeline-version.ts — Publishes a draft
src/server/pipelines/read-stored-config.ts — Reads a stored settings value that may be empty or from an older shape
src/server/pipelines/reindex-stage-positions.ts — Sets positions 1..n in the given order
src/server/pipelines/remove-pipeline-stage.ts — Removes a stage from a draft, drops branches that pointed at it, and closes the gap in positions
src/server/pipelines/reorder-pipeline-stages.ts — Sets the order of a draft's stages
src/server/pipelines/require-draft-stage.ts — Loads a stage and its version, which must be a draft
src/server/pipelines/require-draft-version.ts — Loads a version with its stages (in order)
src/server/pipelines/schemas.ts — Zod input schemas and stage config schemas for the pipeline services
src/server/pipelines/stage-action-config.test.ts — Tests for parseStageActionConfig
src/server/pipelines/stage-action-config.ts — The one outcome a stage of each action type produces
src/server/pipelines/update-pipeline-stage.ts — Changes one stage of a draft
src/server/pipelines/validate-branches.test.ts — Tests for findBranchErrors
src/server/pipelines/validate-branches.ts — Returns one message per branch that cannot be followed: the outcome does not match the stage,

## src/server/rules
src/server/rules/build-rule-view.ts — The rule with its current and draft versions and the version list, read through the given scoped client
src/server/rules/canonical-json.ts — Stable JSON text: object keys sorted at every depth, so equal definitions hash equally
src/server/rules/copy-version-children.ts — Copies the parameters and milestones of one version onto another (used to start a draft from the current version)
src/server/rules/create-draft-version.ts — Opens a draft by copying the current published version
src/server/rules/create-rule.ts — Creates a rule with its first version as a DRAFT (version 0)
src/server/rules/definition-config-hash.ts — SHA-256 of the canonical definition
src/server/rules/get-rule.ts — One rule with its current version, its draft (if any), and the version history
src/server/rules/list-rule-presets.ts — The reviewed statutory presets
src/server/rules/list-rules.ts — Rules in code order with the current published version number, whether a draft is open, and the milestones of the published version (the open draft's while never published)
src/server/rules/load-rule-version.ts — One version with its parameters and milestones, read through the given scoped client
src/server/rules/load-rule.ts — Loads a deadline rule or throws NotFoundError
src/server/rules/milestone-rows.ts — Relational milestone rows for one validated definition
src/server/rules/parameter-rows.ts — Relational parameter rows for one validated definition
src/server/rules/preview-rule-dates.ts — Runs the date engine over a sample period for one version (the current one, the draft, or a named version)
src/server/rules/propose-rule-change.ts — Agent writes to rules never change a live rule
src/server/rules/publish-rule-version.ts — Publishes the open draft: it becomes the next version number and the rule's single current version
src/server/rules/schemas.ts — Zod input schemas for the rule services
src/server/rules/preview-sample-messages.test.ts — Tests: Preview dates names a blank date and shows an example for a made-up one
src/server/rules/sort-keys.ts — Copies a value with object keys sorted at every depth
src/server/rules/stage-rule-preset.ts — Stages a reviewed preset as a draft of the rule with the same code
src/server/rules/to-rule-definition-input.ts — A stored preset definition as the rule definition input
src/server/rules/update-draft-version.ts — Replaces the open draft's definition
src/server/rules/write-version-children.ts — Replaces the parameters and milestones of a draft version with the rows of a validated definition

## src/server/tasks
src/server/tasks/assemble-task-rows.ts — Joins task, company, owner and stage data into list rows
src/server/tasks/assert-task-accepts-stage-change.test.ts — Tests for the plain-words stage-change refusal
src/server/tasks/assert-task-accepts-stage-change.ts — Stages can only move while the task is open (not paused, cancelled or completed)
src/server/tasks/audit-snapshot.ts — Plain values for audit before/after: dates become ISO strings, undefined keys are dropped
src/server/tasks/build-task-stage-seeds.test.ts — Tests for buildTaskStageSeeds
src/server/tasks/build-task-stage-seeds.ts — Builds a new task's stage rows from a pipeline version
src/server/tasks/build-task-title.ts — the "Pipeline - Company" title of a task created without one
src/server/tasks/build-task-where.ts — Builds the Prisma where clause for the task list filters
src/server/tasks/cancel-task.ts — Cancels a task that is not already completed or cancelled; the reason is required and kept in the audit history
src/server/tasks/change-task-status.ts — Shared by pause, resume, cancel and complete
src/server/tasks/complete-task-stage.ts — Service: completes a task stage and moves the task on by its outcome
src/server/tasks/complete-task.ts — Completes a task whose required stages are all done or skipped
src/server/tasks/create-task.ts — Service: creates a task from a published pipeline version, naming it when no title is given
src/server/tasks/due-this-week-range.ts — Today through the Sunday of this week
src/server/tasks/due-windows.test.ts — Tests for due windows
src/server/tasks/end-of-week.ts — Weeks run Monday to Sunday
src/server/tasks/ensure-ad-hoc-version.ts — Returns the published version of the hand-started pipeline, creating the pipeline and version when missing
src/server/tasks/ensure-company-in-workspace.ts — A linked company must be live in the caller's workspace
src/server/tasks/ensure-deadline-for-task.ts — A task can only link a deadline of its own workspace; when the task has a company, the deadline must be that company's
src/server/tasks/ensure-generated-document-for-task.ts — A generated document linked as a stage outcome must be live (not removed or archived) and belong to the task's company
src/server/tasks/ensure-envelope-for-task.ts — An envelope linked as a stage outcome must be live (not removed) and belong to the task's company
src/server/tasks/ensure-envelope-for-task.test.ts — Tests for ensureEnvelopeForTask
src/server/tasks/get-task-counts.ts — Counts of open tasks for the dock badge, or for one company
src/server/tasks/get-task.ts — One task with its pipeline, company, owner and every stage (checklist and outcome included)
src/server/tasks/list-board-stages.ts — Stages of a pipeline's live version, for the task board's columns
src/server/tasks/list-tasks.ts — Lists live tasks with filters and quick filters
src/server/tasks/load-task-refs.ts — Names for the company, owner and pipeline of a set of tasks, loaded with separate queries
src/server/tasks/load-task-stage-rows.ts — Stages of one task in order, each with its checklist and outcome
src/server/tasks/mark-task-failed.ts — Marks a task failed with a reason
src/server/tasks/mark-task-waiting.ts — Marks an open task as waiting on the client
src/server/tasks/overdue-before.ts — The day before which a due date counts as overdue
src/server/tasks/pause-task.ts — Pauses a task that has not finished
src/server/tasks/pick-current-stage.test.ts — Tests for pickCurrentStage
src/server/tasks/pick-current-stage.ts — The first stage still open, in position order
src/server/tasks/propose-task-change.ts — Agent writes never change tasks directly: they create a PENDING Proposal for a person to approve
src/server/tasks/read-task-branches.ts — Reads the branches copied into a task stage
src/server/tasks/reopen-task.ts — Service: reopens a cancelled task
src/server/tasks/require-task-row.ts — Loads a live task row inside a transaction
src/server/tasks/resolve-branch-plan.test.ts — Tests for resolveBranchPlan
src/server/tasks/resolve-branch-plan.ts — Decides what follows a completed stage
src/server/tasks/resume-task.ts — Resumes a paused task
src/server/tasks/retry-task.ts — Retries a failed task and puts it back in progress
src/server/tasks/schemas.ts — Zod input schemas for the task services
src/server/tasks/stage-outcome-rules.test.ts — Tests for normalizeStageOutcome
src/server/tasks/stage-outcome-rules.ts — Checks and normalises the outcome given for a stage type
src/server/tasks/status.test.ts — Tests for deriveTaskStatus
src/server/tasks/status.ts — A task is COMPLETED when every stage is done or skipped, NOT_STARTED when none has moved, otherwise IN_PROGRESS
src/server/tasks/task-row-select.ts — Columns of a task row, used by list, detail and write services
src/server/tasks/task-status-data.ts — Row data to write when a task status changes (failure reason and time only while failed)
src/server/tasks/task-transitions.test.ts — Tests for nextTaskStatus
src/server/tasks/task-transitions.ts — Returns the status a task moves to, or throws ValidationError when the move is not allowed
src/server/tasks/tick-checklist-item.ts — Ticks or unticks one checklist item of a stage
src/server/tasks/update-task.ts — Changes task details: title, description, company, owner, due date, priority and the linked deadline
src/server/tasks/upsert-stage-outcome.ts — Stores the one outcome of a stage
src/server/tasks/ensure-task-owner-member.ts — Checks a task owner is a member of the workspace
src/server/agreements/activate-agreement.ts — Activate agreement (service agreements); a hand activation of a letter finalised only for signing (no completed envelope) also queues the letter's SharePoint filing, after the activation has committed, with its own audit entry (logged if that fails). A hand activation after a completed envelope (the retry when activation after signing failed) counts as signed. A hand activation with no completed envelope needs a reason, recorded with the person.
src/server/agreements/plan-letter-filing-on-activation.ts — planLetterFilingOnActivation(): the SharePoint filing for a finalised letter activated by hand that has none (null when SharePoint is off, an envelope with the letter completed after its last unlock, the letter already has a filing for this version, or anything fails; never throws)
src/server/agreements/activation-grants.ts — Activation grants (service agreements).
src/server/agreements/agreement-master-values.ts — Agreement master values (service agreements).
src/server/agreements/agreement-problems.ts — Agreement problems (service agreements).
src/server/agreements/agreement-values.ts — Agreement values (service agreements).
src/server/agreements/assert-agreement-draft.ts — Assert agreement draft (service agreements).
src/server/agreements/assert-no-live-envelope.ts — Assert no live envelope (service agreements).
src/server/agreements/create-agreement-draft.ts — Create agreement draft (refuses a template that is not an engagement letter)
src/server/agreements/create-agreement-service.ts — Create agreement service (service agreements).
src/server/agreements/default-fee-lines.test.ts — Tests for default fee lines (service agreements).
src/server/agreements/default-fee-lines.ts — Default fee lines (service agreements).
src/server/agreements/find-completed-signing.ts — The completed envelope that signed the text an agreement's letter has now, if any, with when it was signed
src/server/agreements/find-agreement-problems.test.ts — Tests for find agreement problems (service agreements).
src/server/agreements/find-agreement-problems.ts — Find agreement problems (service agreements).
src/server/agreements/find-letter-batch-item.ts — Find letter batch item (service agreements).
src/server/agreements/generate-engagement-letter.ts — Generate engagement letter (service agreements).
src/server/agreements/item-data.ts — Item data (service agreements).
src/server/agreements/item-scalar-data.ts — Item scalar data (service agreements).
src/server/agreements/list-agreement-form-options.ts — List agreement form options (engagement-letter templates only, with the default)
src/server/agreements/list-gone-people.ts — Those an agreement names who left office or the contacts since
src/server/agreements/list-officer-choices.ts — The people in office an agreement can name, each once with all their posts
src/server/agreements/load-replace-choices.ts — Whom to choose from on the agreement page while somebody it names is gone
src/server/agreements/stored-agreement-people.ts — The representatives and signers stored with an agreement; what is no list is nobody
src/server/agreements/stored-agreement-people.test.ts — Reads the lists, and anything else as nobody
src/server/agreements/list-company-agreements.ts — List company agreements (service agreements).
src/server/agreements/load-agreement-envelope.ts — The agreement letter's newest envelope, with each signer's status, link presence and the mail trail
src/server/agreements/load-agreement-row.ts — Load agreement row (service agreements).
src/server/agreements/load-agreement.ts — Load agreement (service agreements), with whether a draft's letter has been signed
src/server/agreements/load-fees-for-audit.ts — The fees of an agreement as its history keeps them
src/server/agreements/load-variant-choices.ts — Load variant choices (service agreements).
src/server/agreements/load-variant-snapshot.ts — Load variant snapshot (service agreements).
src/server/agreements/on-envelope-completed.ts — On envelope completed (service agreements).
src/server/agreements/prepare-draft-items.ts — Prepare draft items (service agreements).
src/server/agreements/read-placeholders.ts — Read placeholders (service agreements).
src/server/agreements/representative-types.ts — Representative types (service agreements).
src/server/agreements/require-entity.ts — Require entity (service agreements).
src/server/agreements/resolve-agreement-entities.ts — Resolve agreement entities (service agreements).
src/server/agreements/resolve-representatives.ts — Resolve representatives (service agreements).
src/server/agreements/rules-for-variants.ts — Rules for variants (service agreements).
src/server/agreements/schemas.ts — Zod input schemas for service agreements.
src/server/agreements/choose-letter.ts — Which document goes for signing as an agreement's letter: chosen, the only one that counts, or its own; else the person is asked
src/server/agreements/give-letter-signers.ts — Gives the draft envelope of an agreement's letter its signers, unless it has some
src/server/agreements/prepare-agreement-envelope.ts — Checks and finalises the letter, and makes its envelope with the letter and its signers in one transaction that checks again under the lock
src/server/agreements/read-signing-stamp.ts — What an agreement and its letter stand at, to see under the lock whether either changed since the checks
src/server/agreements/send-agreement-for-signing.ts — Send agreement for signing (service agreements), keeping the always-CC copies; the letter is finalised for signing without a SharePoint filing (its signed copy is filed instead).
src/server/agreements/plan-letter-signers.ts — Who is asked to sign an agreement's letter: whoever has a place to sign in it
src/server/agreements/load-who-signs-agreement.ts — The representatives and signers the agreement page names, from the same source as sending
src/server/agreements/names-of-agreement-people.ts — The names of the people an agreement was made with, also of those who left
src/server/agreements/assert-may-pick-contacts.ts — Choosing somebody from the contacts needs the right to read them
src/server/agreements/find-letter-agreement.ts — The draft agreement whose letter a document is
src/server/agreements/snapshot-columns.ts — Snapshot columns (service agreements).
src/server/agreements/terminate-agreement.ts — Terminate an effective agreement or cancel a draft (service agreements), each with its own audit wording.
src/server/agreements/to-agreement-view.ts — To agreement view (service agreements).
src/server/agreements/update-agreement-draft.ts — Update agreement draft (service agreements).
src/server/agreements/give-effective-date.ts — Puts the effective date typed in a document into its draft agreement, checked and recorded
src/server/agreements/may-give-effective-date.ts — Whether this person may do that now
src/server/agreements/variant-snapshot-types.ts — Variant snapshot types (service agreements).
src/server/agreements/write-agreement-entities.ts — Write agreement entities (service agreements).
src/server/agreements/write-agreement-items.ts — Write agreement items (service agreements).
src/server/agreements/assert-no-signing-in-progress.ts — refuses manual activation while an envelope is SENT or IN_PROGRESS.
src/server/agreements/record-activation-failure.ts — marks a draft FAILED_RETRYABLE with the error after an automatic activation fails.
src/server/agreements/revert-letter-to-draft.ts — puts a finalised letter back to DRAFT when the draft is saved, closes its unstarted SharePoint filings and returns how many (or null when not unlocked).
src/server/agreements/assert-distinct-signer-emails.ts — Refuses signers sharing an email before any envelope is created
src/server/agreements/load-agreement-envelope.test.ts — Tests the permission check, and that no stored link token leaves the loader
src/server/agreements/agreement-list-row.ts — Type: one row of the agreements list
src/server/agreements/agreement-renewal-date.test.ts — Test: agreement renewal date
src/server/agreements/agreement-renewal-date.ts — The day an agreement term runs out (effective date plus term)
src/server/agreements/assert-engagement-letter-template.ts — Refuses a new agreement whose template is not an engagement letter
src/server/agreements/default-engagement-template-id.ts — The template the new-agreement form starts on (master services agreement first)
src/server/agreements/engagement-templates.test.ts — Test: which templates are engagement letters, and the default one
src/server/agreements/is-engagement-letter-template.ts — Whether a template can be the letter of a service agreement
src/server/agreements/list-agreements.ts — One page of 50 service agreements (Money > Agreements), newest first or sorted by a column across pages, narrowed by company, search, status or renewing soon
src/server/agreements/build-agreement-list-where.ts — One filter for the agreements list and its count
src/server/agreements/build-agreement-rows.ts — Builds agreement list rows (company, title, service count)
src/server/agreements/agreement-sort-value.ts — What an agreement row sorts on
src/server/agreements/count-agreements.ts — How many agreements the list matches
src/server/agreements/agreement-effective-day.ts — The day an agreement took effect: the date entered, else the Singapore day it was activated
src/server/agreements/agreement-status-where.ts — The query condition for one choice of the agreements Status filter
src/server/agreements/find-renewing-agreement-ids.ts — Ids of the effective agreements renewing within 60 days, found before the list is paged
src/server/agreements/is-renewing-soon.ts — Whether a renewal day falls from today to 60 days ahead
src/server/agreements/is-renewing-soon.test.ts — Tests for the renewing-soon window
src/server/billing/apply-default-fee-lines-in-tx.ts — Applies a variant's default fee lines inside a transaction with no permission check (used when assigning a service).
src/server/billing/apply-default-fee-lines.ts — Applies a variant's default fee lines to a service; needs billing:create.
src/server/billing/assert-person-ctx.ts — Assert person ctx (billing).
src/server/billing/billing-constants.ts — Billing constants (billing).
src/server/billing/billing-types.ts — Billing types (billing).
src/server/billing/cents-to-amount-text.ts — Cents to amount text (billing).
src/server/billing/fee-audit-values.ts — What the history of a fee keeps: amount, currency, cadence, custom label and timing
src/server/billing/coverage/apply-coverage.ts — Apply coverage (billing coverage).
src/server/billing/coverage/compute-coverage-issues.test.ts — coverage rule tests
src/server/billing/coverage/compute-coverage-issues.ts — Compute coverage issues (billing coverage).
src/server/billing/coverage/coverage-counts.ts — Coverage counts (billing coverage).
src/server/billing/coverage/coverage-issue-key.ts — Coverage issue key (billing coverage).
src/server/billing/coverage/coverage-issue-message.ts — Coverage issue message (billing coverage).
src/server/billing/coverage/coverage-issue.ts — Coverage issue (billing coverage).
src/server/billing/coverage/coverage-types.ts — Coverage types (billing coverage).
src/server/billing/coverage/line-coverage-issues.ts — Line coverage issues (billing coverage).
src/server/billing/coverage/list-billing-coverage.ts — List billing coverage (billing coverage).
src/server/billing/coverage/load-coverage-services.ts — Load coverage services (billing coverage).
src/server/billing/coverage/reconcile-billing-coverage.ts — Reconcile billing coverage (billing coverage).
src/server/billing/csv/build-billing-csv.test.ts — CSV tests
src/server/billing/csv/build-billing-csv.ts — Build billing csv (billing CSV).
src/server/billing/csv/csv-cell.ts — Csv cell (billing CSV).
src/server/billing/export/export-billing-csv.ts — Export billing csv (billing CSV).
src/server/billing/fee-lines/create-fee-line.ts — adds a fee line
src/server/billing/fee-lines/list-fee-lines.ts — live fee lines of a service
src/server/billing/fee-lines/remove-fee-line.ts — removes a line, cancels its open rows
src/server/billing/fee-lines/to-fee-line-data.ts — stored columns for a fee line
src/server/billing/fee-lines/update-fee-line.ts — changes a fee line
src/server/billing/fee-lines/list-company-fee-lines.ts — services of a company with their fee lines
src/server/billing/fee-lines/set-billing-disposition.ts — Mark a service "Billing not required" with a reason, or reopen the review (permission and audit)
src/server/billing/fee-templates/create-fee-template.ts — adds a variant default fee
src/server/billing/fee-templates/delete-fee-template.ts — removes a default fee
src/server/billing/fee-templates/list-fee-templates.ts — defaults of one variant
src/server/billing/fee-templates/to-fee-template-data.ts — stored columns for a template
src/server/billing/fee-templates/update-fee-template.ts — changes a default fee
src/server/billing/field-errors.ts — Field errors (billing).
src/server/billing/generate/cancel-orphan-occurrences.ts — cancels open rows of removed lines or ended services
src/server/billing/generate/earliest-filing-per-year.ts — Earliest completed filing per year of assessment for a postpaid fee line.
src/server/billing/generate/ended-service-filings-from.ts — The first filing day billed for a service that has ended: the day before the workspace's first billing run with this rule, kept in the audit log
src/server/billing/generate/billed-filing-key.ts — One filing as billing counts it: company, trigger and year of assessment
src/server/billing/generate/claim-filing.ts — Whether a service may bill a filing: nobody has, or it has itself
src/server/billing/generate/load-billed-filings.ts — Which services already have a live bill for which filing
src/server/billing/generate/lock-postpaid-billing.ts — Queues the billing runs and Review again of one workspace
src/server/billing/generate/generate-billing-occurrences.ts — idempotent generation, repricing and cancellation (audited)
src/server/billing/generate/generate-postpaid-occurrences.ts — postpaid rows from completed filings, also for an ended service's filing up to its end date
src/server/billing/generate/generate-prepaid-occurrences.ts — prepaid rows for the window
src/server/billing/generate/load-filings-by-rule.ts — completed filings by rule code, with year of assessment
src/server/billing/generate/load-prepaid-fee-lines.ts — active prepaid lines for generation
src/server/billing/generate/sync-open-occurrences.ts — reprices open rows dated today or later
src/server/billing/generate/cancel-unmatched-occurrences.test.ts — tests for the cancel function.
src/server/billing/generate/cancel-unmatched-occurrences.ts — cancels future open rows of a fee line whose period key is no longer planned, never leaving a planned period without a live current-key row
src/server/billing/generate/expected-occurrence.ts — ExpectedOccurrence type and its key function
src/server/billing/generate/realign-matched-occurrence-dates.ts — moves the date of future matched rows
src/server/billing/generate/cancellation-reasons.ts — Reason constants for generator-made cancellations, and the list of reasons that may reopen
src/server/billing/generate/reopen-cancelled-occurrences.ts — Reopens generator-cancelled rows the schedule expects again
src/server/billing/generate/reopen-postpaid-occurrences.ts — Reopens generator-cancelled postpaid rows when their fee line and service are billable again
src/server/billing/generate/adopt-legacy-occurrences.ts — Adopts the one live open (or system-cancelled) earlier row of a planned period by rewriting its keys; blocks periods with billed, waived or several live rows
src/server/billing/generate/adopt-legacy-occurrences.test.ts — Tests for adopting, blocking and skipping earlier rows by status, count and cancellation reason
src/server/billing/generate/cancel-open-occurrences.ts — The one system cancellation of open rows (status, time, reason), shared by the generator and the repair script
src/server/billing/generate/duplicate-occurrence-types.ts — Types for the duplicate open-row check and its resolution
src/server/billing/generate/find-periods-with-current-row.ts — Periods that already have a live row with the current generation keys
src/server/billing/generate/find-duplicate-occurrences.ts — Finds the live rows of every fee line and period that has more than one, with their status
src/server/billing/generate/find-repeated-period-keys.ts — Fee line and period pairs with more than one live row, counted by the database
src/server/billing/generate/cancel-open-occurrences.test.ts — Tests that only open, un-overridden rows are cancelled
src/server/billing/generate/group-duplicate-occurrences.ts — Groups live rows by fee line and period
src/server/billing/generate/has-current-generation-keys.ts — True when a row has exactly the keys the generator writes today
src/server/billing/generate/plan-duplicate-resolution.ts — Keeps the current-key row of a clean repeated set and cancels the rest, or skips the set with a reason
src/server/billing/generate/plan-duplicate-resolution.test.ts — Tests for the key check, grouping and resolution plan
src/server/billing/json-input.ts — Json input (billing).
src/server/billing/keep-untouched-fee-fields.ts — What a fee edit leaves out (currency, order, custom label, tiers) is kept as stored
src/server/billing/new-cadence-rule.ts — Custom cadence is only for a fee that already has it
src/server/billing/list/build-occurrence-where.ts — where clause for the list
src/server/billing/list/list-billing-occurrences.ts — list with tab counts, search and company filter
src/server/billing/list/list-company-billing.ts — one company's occurrences for its tab
src/server/billing/list/count-open-occurrences.ts — Counts open rows only (billed, waived and cancelled are left out)
src/server/billing/list/count-open-occurrences.test.ts — Tests for counting open rows
src/server/billing/list/load-occurrence-lookups.ts — names and fee terms for a page
src/server/billing/list/occurrence-include.ts — occurrence row type
src/server/billing/list/search-ids.ts — ids matching a search text
src/server/billing/list/to-occurrence-dto.ts — row to plain DTO
src/server/billing/mutate/defer-occurrence.ts — moves an open occurrence's date (audited)
src/server/billing/mutate/enter-occurrence-quantity.ts — prices a tiered quantity (audited)
src/server/billing/mutate/load-occurrence.ts — loads an occurrence or not-found
src/server/billing/mutate/mark-occurrences-billed.ts — bulk billed with date and reference (audited)
src/server/billing/mutate/reopen-occurrence.ts — billed or waived back to open (audited)
src/server/billing/mutate/waive-occurrence.ts — waives an open occurrence with reason (audited)
src/server/billing/mutate/assert-tiered-quantities-entered.ts — refuses billing a tiered row with no quantity
src/server/billing/outside/classify-outside-work.test.ts — classify tests
src/server/billing/outside/classify-outside-work.ts — suggested action (+ test)
src/server/billing/outside/list-outside-engagement.ts — companies with uncovered work
src/server/billing/parse-amount-cents.test.ts — amount parsing and formatting tests
src/server/billing/parse-amount-cents.ts — Parse amount cents (billing).
src/server/billing/postpaid/is-postpaid-trigger.ts — Is postpaid trigger (billing).
src/server/billing/postpaid/postpaid-generation-key.ts — Postpaid generation key (billing).
src/server/billing/postpaid/postpaid-period-key.ts — Postpaid period key (billing).
src/server/billing/reconcile/reconcile-billing.ts — generation window plus coverage, for the job
src/server/billing/schedule/add-months.ts — Add months (billing).
src/server/billing/schedule/enumerate-prepaid-periods.test.ts — period enumeration tests
src/server/billing/schedule/enumerate-prepaid-periods.ts — Enumerate prepaid periods (billing).
src/server/billing/schedule/prepaid-period-key.ts — Prepaid period key (billing).
src/server/billing/schemas.ts — Zod input schemas for billing.
src/server/billing/tiered/describe-tiered-pricing.ts — Describe tiered pricing (tiered pricing).
src/server/billing/tiered/hundredths-to-text.ts — Hundredths to text (tiered pricing).
src/server/billing/tiered/hundredths.ts — Hundredths (tiered pricing).
src/server/billing/tiered/parse-tiered-pricing.ts — Parse tiered pricing (tiered pricing).
src/server/billing/tiered/price-tiered-quantity.test.ts — Tests for price tiered quantity (tiered pricing).
src/server/billing/tiered/price-tiered-quantity.ts — Price tiered quantity (tiered pricing).
src/server/billing/tiered/quantity-text.ts — Quantity text (tiered pricing).
src/server/billing/tiered/tiered-pricing-errors.ts — Tiered pricing errors (tiered pricing).
src/server/billing/tiered/tiered-pricing-types.ts — Tiered pricing types (tiered pricing).
src/server/billing/tiered/units-cost.ts — Units cost (tiered pricing).
src/server/billing/tiered/tiered-money-text.ts — TieredMoneyText (renamed from money-text.ts)
src/server/billing/timing-rules.ts — Timing rules (billing).
src/server/billing/timing/derive-billing-timing.test.ts — timing state tests
src/server/billing/timing/derive-billing-timing.ts — Derive billing timing (billing).
src/server/billing/timing/occurrence-status-label.ts — The one status wording for a billing row, shared by the company tab, Money billing and the CSV
src/server/billing/timing/occurrence-status-label.test.ts — Tests for the shared status wording
src/server/billing/billing-limits.ts — BILLING_BULK_LIMIT (500) and the generation transaction timeout options
src/server/coa/account-type-label.test.ts — Tests for account type label (chart of accounts).
src/server/coa/account-type-label.ts — Account type label (chart of accounts).
src/server/coa/account-type-order.ts — Account type order (chart of accounts).
src/server/coa/assert-company-exists.ts — Assert company exists (chart of accounts).
src/server/coa/assert-person-write.ts — Assert person write (chart of accounts).
src/server/coa/build-account-tree.test.ts — Tests for build account tree (chart of accounts).
src/server/coa/build-account-tree.ts — Build account tree (chart of accounts).
src/server/coa/create-account.ts — Create account (code unique across the whole chart)
src/server/coa/create-mapping.ts — Create mapping (chart of accounts).
src/server/coa/delete-account.ts — Delete account (chart of accounts).
src/server/coa/delete-mapping.ts — Delete mapping (chart of accounts).
src/server/coa/list-accounts.ts — List accounts (chart of accounts).
src/server/coa/list-company-options.ts — List company options (chart of accounts).
src/server/coa/list-mappings.ts — List mappings (chart of accounts).
src/server/coa/list-mappings.test.ts — Test that the mappings list says it was cut only when rows were left out
src/server/coa/load-parent-map.ts — Load parent map (chart of accounts).
src/server/coa/provider-label.ts — Provider label (chart of accounts).
src/server/coa/resolve-parent.ts — Resolve parent (chart of accounts).
src/server/coa/schemas.ts — Zod input schemas for chart of accounts.
src/server/coa/account-messages.test.ts — Chart of accounts messages end with a full stop
src/server/coa/to-account-dto.ts — To account dto (chart of accounts).
src/server/coa/to-mapping-dto.ts — To mapping dto (chart of accounts).
src/server/coa/update-account.ts — Update account (code unique across the whole chart)
src/server/coa/update-mapping.ts — Update mapping (chart of accounts).
src/server/coa/would-create-cycle.test.ts — Tests for would create cycle (chart of accounts).
src/server/coa/would-create-cycle.ts — Would create cycle (chart of accounts).
src/server/coa/assert-unique-account-code.ts — Refuses an account code already used anywhere in the chart
src/server/fx/assert-person-write.ts — Assert person write (exchange rates).
src/server/fx/create-manual-rate.ts — Create manual rate (exchange rates).
src/server/fx/delete-manual-rate.ts — Delete manual rate (exchange rates).
src/server/fx/divide-round-half-up.test.ts — Tests for divide round half up (exchange rates).
src/server/fx/divide-round-half-up.ts — Divide round half up (exchange rates).
src/server/fx/inverse-rate-scaled.test.ts — Tests for inverse rate scaled (exchange rates).
src/server/fx/inverse-rate-scaled.ts — Inverse rate scaled (exchange rates).
src/server/fx/list-rates.ts — List rates to SGD with search, filters and the latest-per-currency view, worked out in the database
src/server/fx/rate-order-by.ts — Database order for the rates list, ending on the id
src/server/fx/rate-order-by.test.ts — Tests the rates order: column first, id last, missing inverse last
src/server/fx/rate-sort-value.ts — What a rate sorts on under each column
src/server/fx/rate-sort-value.test.ts — Test: rates sort on numbers as numbers, and sources in the stored order
src/server/fx/rate-preference.ts — Rate preference (exchange rates).
src/server/fx/rate-scale.ts — Rate scale (exchange rates).
src/server/fx/rate-source-label.test.ts — Tests for rate source label (exchange rates).
src/server/fx/rate-source-label.ts — Rate source label (exchange rates).
src/server/fx/rate-text-to-scaled.test.ts — Tests for rate text to scaled (exchange rates).
src/server/fx/rate-text-to-scaled.ts — Rate text to scaled (exchange rates).
src/server/fx/scaled-to-rate-text.test.ts — Tests for scaled to rate text (exchange rates).
src/server/fx/scaled-to-rate-text.ts — Scaled to rate text (exchange rates).
src/server/fx/schemas.ts — Zod input schemas for exchange rates.
src/server/fx/to-rate-dto.ts — To rate dto (exchange rates).
src/server/fx/update-manual-rate.ts — Update manual rate (exchange rates).
src/server/fx/build-rate-where.ts — The where clause for the rates list (filters and search)
src/server/fx/count-rates.ts — How many rates match the filters, and how many currencies they cover
src/server/fx/latest-rate-per-currency.test.ts — Test: latest rate per currency
src/server/fx/latest-rate-per-currency.ts — One rate per currency: the newest, a manual rate winning a tie
src/server/fx/load-rate-freshness.ts — Newest MAS rate date and last import time, for the stale-rates warning
src/server/fx/rate-staleness.test.ts — Test: when the rates count as out of date
src/server/fx/rate-staleness.ts — How old the newest rate is and whether that is too old
src/server/fx/rate-types-matching.test.ts — Test: rate sources matching typed text
src/server/fx/rate-types-matching.ts — The rate types whose source name contains the typed text
src/server/billing/list/build-occurrence-where.test.ts — Tests the Upcoming, Due and Overdue date rules and the range/family filters
src/server/billing/list/find-family-service-ids.ts — Ids of client services in a named service family, for the billing family filter
src/server/billing/list/list-billing-families.ts — Service family names with client services, for the billing family filter
src/server/billing/list/timing-date-filter.ts — Expected-date bounds for the Upcoming, Due and Overdue tabs
src/server/billing/timing/due-window-end.ts — Last day that still counts as Due (today + 14 days)
src/server/client-services/group-services-by-family.test.ts — Tests grouping services by family
src/server/client-services/group-services-by-family.ts — Groups services by family name in name order
src/server/client-services/service-status-where.ts — Where clause for the Active, Paused, Ended and Archived service switch
src/server/client-services/get-service-owner.ts — Which company a client service belongs to, by service id alone: live (active, paused, ended) or removed
src/server/client-services/compute-service-warnings.test.ts — tests for the warning lines
src/server/client-services/compute-service-warnings.ts — builds the warning lines for one service (service name left off when bare); overdue lines name the next steps other than filing
src/server/client-services/load-roster-signals.ts — loads Warnings and Billing data for the services roster, and each active service's own warnings, with the next steps of its overdue deadlines
src/server/client-services/pick-next-billing.test.ts — tests for the next billing pick
src/server/client-services/pick-next-billing.ts — picks the next open billing date and its status
src/server/pipelines/archive-marker.ts — Reason marker that makes a soft-deleted pipeline an archived one
src/server/pipelines/archive-pipeline.ts — Archives a pipeline (pipelines:update, audited)
src/server/pipelines/copy-pipeline-name.test.ts — Tests the '<name> (copy)' naming
src/server/pipelines/copy-pipeline-name.ts — Builds '<name> (copy)' within the 200 character limit
src/server/pipelines/duplicate-pipeline.ts — Duplicates a pipeline with its stages and settings as a draft (pipelines:create, audited)
src/server/pipelines/unarchive-pipeline.ts — Unarchives a pipeline (pipelines:update, audited)
src/server/migration-import/oakcloud-backup/backup-handle.ts — handle type for an opened backup (manifest, readTableRows, readFileBytes, dispose)
src/server/migration-import/oakcloud-backup/backup-import-error.ts — error class for every refusal, with messages that carry no secrets or row values
src/server/migration-import/oakcloud-backup/check-entry-name.ts — allows only manifest, db/<table>.jsonl and files/<key> entries
src/server/migration-import/oakcloud-backup/check-manifest-entries.ts — confirms every manifest table and file was extracted
src/server/migration-import/oakcloud-backup/check-manifest-format.ts — refuses non-Oakcloud or unsupported-version manifests
src/server/migration-import/oakcloud-backup/constants.ts — Oakcloud layout constants (magic, sizes, fixed scrypt parameters, name limit)
src/server/migration-import/oakcloud-backup/create-archive-decipher.ts — AES-256-GCM decipher with the file tag set
src/server/migration-import/oakcloud-backup/create-byte-budget.ts — counts decompressed bytes against the limit before each entry opens
src/server/migration-import/oakcloud-backup/create-entry-splitter.ts — splits the decompressed stream into entries written exclusively to staging
src/server/migration-import/oakcloud-backup/decode-oakcloud-secret.ts — plain value for oakcloud-plain:, otherwise locked
src/server/migration-import/oakcloud-backup/decrypt-and-split.ts — streams ciphertext through decipher, gunzip and splitter
src/server/migration-import/oakcloud-backup/derive-backup-key.ts — scrypt key derivation with the fixed parameters
src/server/migration-import/oakcloud-backup/drain-stream.ts — last pipeline stage that discards bytes already written to disk
src/server/migration-import/oakcloud-backup/entry-header.ts — parses one entry header (name length, name, size)
src/server/migration-import/oakcloud-backup/entry-target.ts — resolves an entry path under staging and refuses escapes
src/server/migration-import/oakcloud-backup/extract-archive.ts — extracts the whole archive to staging, removing it on failure
src/server/migration-import/oakcloud-backup/is-safe-storage-key.ts — predicate for safe storage keys
src/server/migration-import/oakcloud-backup/make-staging-dir.ts — creates a fresh staging folder
src/server/migration-import/oakcloud-backup/manifest-schema.ts — zod schema for FullBackupManifest (format 1) and its type
src/server/migration-import/oakcloud-backup/open-entry-file.ts — creates an entry file exclusively
src/server/migration-import/oakcloud-backup/open-oakcloud-backup.ts — opens a backup and returns the read-only handle
src/server/migration-import/oakcloud-backup/parse-archive-header.ts — checks magic, version and length; returns salt and IV
src/server/migration-import/oakcloud-backup/parse-row-line.ts — parses one JSONL row, keeping exact text for listed numbers
src/server/migration-import/oakcloud-backup/read-archive-frame.ts — reads the header and trailing tag only
src/server/migration-import/oakcloud-backup/read-backup-file-bytes.ts — reads a stored file by manifest key with size and SHA-256 checks
src/server/migration-import/oakcloud-backup/read-backup-manifest.ts — reads and validates manifest.json
src/server/migration-import/oakcloud-backup/read-exactly.ts — reads a fixed-size span or fails
src/server/migration-import/oakcloud-backup/read-import-limit.ts — reads OAKCLOUD_IMPORT_MAX_BYTES (default 50 GB)
src/server/migration-import/oakcloud-backup/read-table-rows.ts — streams one manifest table's rows and checks the row count
src/server/migration-import/oakcloud-backup/remove-staging-dir.ts — removes a staging folder
src/server/migration-import/oakcloud-backup/scan-top-level-numbers.ts — exact text of top-level numeric members
src/server/migration-import/oakcloud-backup/skip-space.ts — JSON token skippers used by the number scanner
src/server/migration-import/oakcloud-backup/skip-string.ts — JSON token skippers used by the number scanner
src/server/migration-import/oakcloud-backup/skip-value.ts — JSON token skippers used by the number scanner
src/server/migration-import/oakcloud-backup/split-safe-path.ts — splits a path, refusing traversal, absolute paths, backslashes and NUL
src/server/migration-import/oakcloud-backup/to-backup-error.ts — maps failures to a refusal (disk errors reported as disk)
src/server/migration-import/oakcloud-backup/write-all.ts — writes a full buffer to a file descriptor
src/server/pipelines/stage-limit-key.ts — Position and name key used to match a stage's time limit
src/server/rules/list-rule-impact.ts — Open deadlines a rule change would recalculate
src/server/tasks/build-task-status-proposal.ts — the one agent task-status proposal shape, shared by the MCP tool and changeTaskStatus
src/server/client-services/billing-schedule.test.ts — Its test
src/server/client-services/billing-schedule.ts — Whether a service has a billing schedule (Scheduled, none, not required) for the roster Billing cell
src/server/client-services/roster-service-where.test.ts — Test for the roster where clause
src/server/client-services/roster-service-where.ts — Where clause for roster status, search and company
src/server/pipelines/assert-stage-settings-ready.ts — publish check: new stage types have their settings and the named form, service, member and role exist
src/server/pipelines/find-missing-stage-settings.test.ts — tests findMissingStageSettings
src/server/pipelines/find-missing-stage-settings.ts — what a form, request, approval, service or wait stage still needs before publishing
src/server/pipelines/load-stage-setting-options.ts — the forms, services, members and roles the stage builder can pick
src/server/pipelines/read-stage-setting.ts — one text setting of a stage (for example formId), or null
src/server/tasks/stages/advance-task-stages.ts — one pass of the stage job for a workspace
src/server/tasks/stages/advance-wait-until-stages.ts — completes Wait until a date stages whose Singapore day has come
src/server/tasks/stages/assert-stage-run-person.ts — only a signed-in person starts a stage action; agents are refused
src/server/tasks/stages/auto-complete-stage.ts — completes a stage for an outside event under a tasks:update system ctx; never throws
src/server/tasks/stages/complete-stages-linked-to.ts — completes the stages that started an answered form link or document request; never throws
src/server/tasks/stages/compute-wait-target.test.ts — tests computeWaitTarget
src/server/tasks/stages/compute-wait-target.ts — the day a Wait until a date stage ends (set date, or deadline due date plus offset)
src/server/tasks/stages/create-stage-service.ts — Create service stage: assigns the catalog variant to the task's company and completes the stage
src/server/tasks/stages/decide-stage-approval.ts — Approval stage: the named approver approves or rejects with a note
src/server/tasks/stages/hand-stage-to-score.ts — Agent step stage: hands the task to Score with the PIPELINE_STEP trigger
src/server/tasks/stages/is-linked-record-answered.ts — whether a form link has a submission or a document request is resolved
src/server/tasks/stages/is-stage-approver.ts — whether a person is the stage's named approver (YES, NO or UNNAMED)
src/server/tasks/stages/load-runnable-stage.ts — loads a stage of a type that is the task's current open stage, with its task
src/server/tasks/stages/record-stage-link.ts — saves the record a stage started on the stage, with an audit row
src/server/tasks/stages/require-task-company.ts — the task must have a company for the form, request and service stages
src/server/tasks/stages/send-stage-document-request.ts — Document request stage: creates and sends the request with the stage's items
src/server/tasks/stages/send-stage-form.ts — Form request stage: mails the form link to the company's primary contact
src/server/tasks/stages/stage-run-schemas.ts — zod schemas for starting a stage action and deciding an approval
src/server/tasks/stages/sync-linked-stages.ts — job catch-up for form and document request stages whose record was answered
src/server/tasks/stages/record-agent-stage-report.ts — Records Score's DONE report on the current Agent step stage ("Score reported done"); never completes it
src/server/tasks/stages/confirm-agent-stage-report.ts — A person confirms Score's done report and completes the Agent step stage through the normal path, audited
src/server/tasks/count-tasks-by-pipeline.ts — Grouped open and total task counts per pipeline over all matching tasks, for the board chips
src/server/tasks/default-task-title.ts — The format of the title given to a task created without one
src/server/tasks/is-task-overdue.test.ts — Tests which tasks count as overdue
src/server/tasks/is-task-overdue.ts — Says whether a task is overdue, by the same rule as the Overdue filter
src/server/tasks/open-task-statuses.ts — The statuses of a task that is still to do
src/server/fx/fx-rates.invariants.test.ts — Rate arithmetic invariants: rounding, scaled text, inverse rate, manual rate form
src/server/tasks/state-machines.invariants.test.ts — State machine invariants for tasks and document requests, deadline timing, request expiry and rate age

## src/server/firm-calendar
src/server/firm-calendar/apply-calendar-changes.ts — Carries out a plan against Graph (POST, PATCH, DELETE), writes each link row after its call; a 404 on update makes a new event, a 404 on delete is fine, a 401, 403, 429 or 503 stops the run; failed calls are logged with status only
src/server/firm-calendar/audit-calendar-sync.ts — One audit entry with the counts so far when a sync changed something or made the calendar; returns the result line
src/server/firm-calendar/build-event-payload.test.ts — The all-day event: day, zone, subject, body, free, no reminder, hash
src/server/firm-calendar/build-event-payload.ts — The all-day Singapore event of one entry: subject (title · company), person, status and path, free, no reminder
src/server/firm-calendar/calendar-constants.ts — 180-day window, Asia/Singapore, the extended property id that tags our events, the code of a missing tag, format version, page size and the job's one grant
src/server/firm-calendar/calendar-events-path.ts — The events path of one calendar in the shared mailbox, ids encoded
src/server/firm-calendar/calendar-types.ts — Types of the firm calendar: entry, payload, desired event, link row, target, listed event, plan, counts, link store
src/server/firm-calendar/db-link-store.ts — The link store on CalendarEventLink (save replaces, drop removes)
src/server/firm-calendar/event-content-hash.ts — 64-character hash of what would be sent, with the format version
src/server/firm-calendar/event-tag.ts — "<workspaceId>:<KIND>:<id>": the tag value of one event, so workspaces sharing a calendar keep apart
src/server/firm-calendar/event-key.ts — "DEADLINE:<id>" or "TASK:<id>": the map key of one source
src/server/firm-calendar/firm-calendar-message.ts — The short result line: counts only, no titles or names
src/server/firm-calendar/firm-calendar-result.ts — Type of what a calendar sync reports
src/server/firm-calendar/firm-calendar-settings.ts — The enabled Microsoft 365 connector with the calendar switch on and a mailbox (the one every Microsoft 365 feature uses: the enabled default, else the only enabled one, or the connector passed in), settings read in memory only
src/server/firm-calendar/list-own-events.ts — Events of the calendar that carry this workspace's tag (documented $filter); anything without a strict tag is dropped; throws when events come back without the tag property
src/server/firm-calendar/load-calendar-entries.test.ts — The window (today in Singapore to 180 days, both included) and the link with or without APP_URL
src/server/firm-calendar/load-calendar-entries.ts — What should be on the calendar: open deadlines and open tasks due from today to 180 days ahead
src/server/firm-calendar/load-deadline-entries.ts — Open deadlines in the window (no row cap), with company, rule name and responsible person
src/server/firm-calendar/load-event-links.ts — The CalendarEventLink rows of one connector
src/server/firm-calendar/load-remembered-calendar-id.ts — The calendar id kept from an earlier run, or null
src/server/firm-calendar/load-task-entries.ts — Open tasks with a due date in the window (not completed, cancelled or in the bin; not of a removed company)
src/server/firm-calendar/next-day-key.ts — The day after a YYYY-MM-DD key (the end of an all-day event)
src/server/firm-calendar/parse-event-tag.ts — Reads a tag value strictly (this workspace's id, DEADLINE or TASK, then an id); anything else is not ours
src/server/firm-calendar/plain-sync-error.test.ts — A refused Graph call becomes plain words with the status only (400, throttling and a missing tag have their own)
src/server/firm-calendar/plain-sync-error.ts — Turns a GraphError into a plain ConflictError message; other errors pass through
src/server/firm-calendar/plan-calendar-changes.test.ts — Create, nothing, update, take over by tag, remove, duplicates, kinds kept apart, a linked event not listed is sent again (never created or deleted blind)
src/server/firm-calendar/plan-calendar-changes.ts — Pure plan: what to create, send again (also a linked event that is not listed), delete (only events listed with our tag) and unlink so the calendar matches the wanted events
src/server/firm-calendar/reconcile-firm-calendar.test.ts — Against the fake Graph: create, update, delete, recreate when gone (PATCH 404 then POST), an empty list makes no copies, pinned tag query, two workspaces, missing tag stops, 429 stops, logging, idempotent second run, take over after a restore, foreign events untouched
src/server/firm-calendar/reconcile-firm-calendar.ts — One pass over one calendar: read our events by tag, plan, apply (counts kept in the object passed in)
src/server/firm-calendar/remember-firm-calendar.ts — Keeps the calendar's id and name for the connector (FirmCalendar)
src/server/firm-calendar/resolve-firm-calendar.test.ts — Calendar found by name, found again without a kept id, created when missing, refusal creates nothing
src/server/firm-calendar/resolve-firm-calendar.ts — Finds the calendar by name in the shared mailbox, creates it only when none has that name; says whether the remembered one still exists
src/server/firm-calendar/run-firm-calendar-sync.ts — One sync under the lock: token, calendar, clear the old calendar when it changed (the new one is remembered only when that left no failure, and the result line then says it is not filled), wanted events, reconcile, audit entry in a finally
src/server/firm-calendar/sync-firm-calendar.ts — Service for "Sync calendar now" and the job: checks permission, one run at a time per workspace, button only for the connector the job uses, plain errors
src/server/firm-calendar/to-desired-event.ts — An entry with its payload, key and hash

## Scopes of work of agreements
src/server/agreements/list-scope-problems.ts — The services of an agreement whose scope of work cannot print, with the reason, the wording Setup has now and whether it may be taken
src/server/agreements/list-returned-scopes.ts — The services with wording from Setup whose agreed wording can be printed again
src/server/agreements/find-taken-scopes.ts — The services that still have the wording they took, with the agreed copy the audit keeps
src/server/agreements/taken-scopes-in.ts — Which services of one agreement may go back to the copy from before, worked out from its audit entries
src/server/agreements/return-to-agreed-scope.ts — Puts the agreed copy back on a service once it can be printed again
src/server/agreements/put-scope-copy.ts — Puts another copy of the scope of work on a service, with its audit entry; opens the final letter of a draft, touches none of an agreement in effect
src/server/agreements/take-current-scope.ts — Puts the current wording on one service of an agreement because a person said so, when the agreed one cannot print: on a draft, or in effect when nothing of the agreed one is kept

## src/server/templates/library
src/server/templates/library/assert-fields-fit.ts — Refuses a new text of a section (doc) that asks for something under a name another section in one of its templates has for something else: one answer would stand for both
src/server/templates/library/create-library-section.ts — Adds a section to the library from the "Add section" dialog
src/server/templates/library/assert-may-be-scope.ts — Refuses a section with a signature block as a service's scope of work, and holds it until the save ends
src/server/templates/library/assert-may-be-signed.ts — Refuses a signature block in the wording of a scope of work
src/server/templates/library/kept-wording.ts — The wording a save without one keeps, or why there is none to keep
src/server/templates/library/list-library-sections.ts — The live sections of the library by name, with their kind and what a template starts with
src/server/templates/library/refresh-section-wordings.ts — The wording of now of the sections a template on screen follows; one that is gone is left out
src/server/templates/library/load-readable-partials.ts — The sections named by a text on screen, no more than the person may read
src/server/templates/library/list-section-users.ts — where each section is used: templates and services by count, and by name for somebody who may see them
src/server/templates/library/save-section-to-library.ts — Puts a section of a template, as it is in the editor now, in the library
src/server/templates/library/stored-settings-json.ts — The settings column of a section, from settings given or read back

## src/server/agreements (letter names)
src/server/agreements/is-agreement-letter-name.ts — Whether a name reads as that of an engagement letter
