# Server services, Phase 2 (tasks, pipelines, deadlines, client-services, calendar, catalog, rules)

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

## src/server/client-services
src/server/client-services/as-record.ts — Json columns that hold objects: anything else reads as an empty object
src/server/client-services/assign-service-variant.ts — Starts a client service from a service variant: creates the service and one rule row per variant link
src/server/client-services/build-client-rule-row.ts — Builds the client rule row for a variant rule link
src/server/client-services/build-cycle-periods.test.ts — Tests for buildCyclePeriods
src/server/client-services/build-cycle-periods.ts — Periods of a cadence from the service start, up to horizonEnd
src/server/client-services/build-cycle-plan.ts — Plans the cycles and deadline occurrences a service should have
src/server/client-services/end-service.ts — Ends a service on an end date
src/server/client-services/generate-service-cycles.ts — Service: generates the cycles and deadlines of a client service
src/server/client-services/get-services-roster.ts — Services page: one row per live company, one column per active service family, each cell the company's service in that family
src/server/client-services/hash-json.ts — SHA-256 of a JSON value, for evaluation and configuration hashes
src/server/client-services/is-blank.ts — True for undefined, null and blank strings: a parameter with no usable value
src/server/client-services/list-client-services.ts — Every live service of one company, newest start first, each with its rule summaries
src/server/client-services/list-services-by-variant.ts — Live services of one service variant, with the company name for each
src/server/client-services/load-business-holidays.ts — The active business calendar and its holidays, as Singapore midnights for the date engine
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
src/server/client-services/plan-period.ts — Type of a period handed to the cycle plan builder
src/server/client-services/obligation-period-from-cycle.ts — Maps a planned period to the obligation period input of the date engine
src/server/client-services/load-company-period-facts.ts — Loads the company facts the period planner needs (year end, incorporation date, confirmed periods)
src/server/client-services/holiday-coverage-warnings.ts — Warns for years with due dates but no holidays loaded in the business calendar
src/server/client-services/deadline-reconcile-grants.ts — The permission grants a deadline reconcile run needs
src/server/client-services/build-rule-periods.ts — Periods per rule: obligation periods from the company's financial periods, or service cadence periods for rolling rules
src/server/client-services/build-rule-periods.test.ts — Tests for buildRulePeriods
src/server/client-services/apply-cycle-plan-diff.ts — Applies a cycle plan to a service in one transaction: add missing, re-date open, cancel dropped; audits only on change

## src/server/deadlines
src/server/deadlines/assemble-deadline-rows.ts — Adds company, service, cycle and owner names to occurrence rows
src/server/deadlines/assign-deadline-owner.ts — Sets the monitoring owner of an occurrence
src/server/deadlines/build-deadline-where.ts — Owner means monitoringOwnerId
src/server/deadlines/close-deadline.ts — Closes an open deadline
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
src/server/deadlines/list-deadlines.ts — Table view: one page of occurrences, earliest due first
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

## src/server/pipelines
src/server/pipelines/ad-hoc-pipeline-name.ts — Holds tasks started by hand, without a pipeline
src/server/pipelines/add-pipeline-stage.ts — Appends a stage to a draft version
src/server/pipelines/assert-branches-valid.ts — Throws a ValidationError when stage branches are invalid
src/server/pipelines/copy-version-stages.ts — Copies the stages of one version into another
src/server/pipelines/create-pipeline-draft.ts — Opens a new draft version
src/server/pipelines/create-pipeline.ts — Creates a pipeline with an empty draft version 1
src/server/pipelines/get-pipeline-health.ts — Health of a pipeline across all its versions: open tasks, overdue tasks, and per-stage numbers
src/server/pipelines/get-pipeline.ts — One pipeline with every version (newest first) and the stages of each version in order
src/server/pipelines/json-nullable-input.ts — Json input for a nullable Json column: null is stored as a database NULL
src/server/pipelines/json-object.ts — Json input for a settings object (never null)
src/server/pipelines/list-pipelines.ts — Lists live pipelines with their live (latest published) version and whether a draft is open
src/server/pipelines/pipeline-health-math.test.ts — Tests for computePipelineHealth
src/server/pipelines/pipeline-health-math.ts — Pure math for pipeline health: stage times and bottlenecks
src/server/pipelines/propose-pipeline-change.ts — Agent writes never change pipelines directly: they create a PENDING Proposal for a person to approve
src/server/pipelines/publish-pipeline-version.ts — Publishes a draft
src/server/pipelines/read-stored-config.ts — Reads a stored settings value that may be empty or from an older shape
src/server/pipelines/reindex-stage-positions.ts — Sets positions 1..n in the given order
src/server/pipelines/remove-pipeline-stage.ts — Removes a stage from a draft, drops branches that pointed at it, and closes the gap in positions
src/server/pipelines/reorder-pipeline-stages.ts — Sets the order of a draft's stages
src/server/pipelines/require-draft-stage.ts — Loads a stage and its version, which must be a draft
src/server/pipelines/require-draft-version.ts — Loads a version with its stages (in order)
src/server/pipelines/schemas.ts — Zod input schemas and stage config schemas for the pipeline services
src/server/pipelines/scoped-tx.ts — The transaction client that callbacks of getScopedDb(ctx).$transaction receive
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
src/server/rules/list-rules.ts — Rules in code order with the current published version number and whether a draft is open
src/server/rules/load-rule-version.ts — One version with its parameters and milestones, read through the given scoped client
src/server/rules/load-rule.ts — Loads a deadline rule or throws NotFoundError
src/server/rules/milestone-rows.ts — Relational milestone rows for one validated definition
src/server/rules/parameter-rows.ts — Relational parameter rows for one validated definition
src/server/rules/preview-rule-dates.ts — Runs the date engine over a sample period for one version (the current one, the draft, or a named version)
src/server/rules/propose-rule-change.ts — Agent writes to rules never change a live rule
src/server/rules/publish-rule-version.ts — Publishes the open draft: it becomes the next version number and the rule's single current version
src/server/rules/schemas.ts — Zod input schemas for the rule services
src/server/rules/scoped-tx.ts — The transaction (or scoped client) type that rule helpers accept, so they can run in or outside a transaction
src/server/rules/sort-keys.ts — Copies a value with object keys sorted at every depth
src/server/rules/stage-rule-preset.ts — Stages a reviewed preset as a draft of the rule with the same code
src/server/rules/to-rule-definition-input.ts — A stored preset definition as the rule definition input
src/server/rules/update-draft-version.ts — Replaces the open draft's definition
src/server/rules/write-version-children.ts — Replaces the parameters and milestones of a draft version with the rows of a validated definition

## src/server/tasks
src/server/tasks/assemble-task-rows.ts — Joins task, company, owner and stage data into list rows
src/server/tasks/assert-task-accepts-stage-change.ts — Stages can only move while the task is open (not paused, cancelled or completed)
src/server/tasks/audit-snapshot.ts — Plain values for audit before/after: dates become ISO strings, undefined keys are dropped
src/server/tasks/build-task-stage-seeds.test.ts — Tests for buildTaskStageSeeds
src/server/tasks/build-task-stage-seeds.ts — Builds a new task's stage rows from a pipeline version
src/server/tasks/build-task-where.ts — Builds the Prisma where clause for the task list filters
src/server/tasks/cancel-task.ts — Cancels a task that is not already completed or cancelled
src/server/tasks/change-task-status.ts — Shared by pause, resume, cancel and complete
src/server/tasks/complete-task-stage.ts — Service: completes a task stage and moves the task on by its outcome
src/server/tasks/complete-task.ts — Completes a task whose required stages are all done or skipped
src/server/tasks/create-task.ts — Service: creates a task from a published pipeline version
src/server/tasks/due-this-week-range.ts — Today through the Sunday of this week
src/server/tasks/due-windows.test.ts — Tests for due windows
src/server/tasks/end-of-week.ts — Weeks run Monday to Sunday
src/server/tasks/ensure-ad-hoc-version.ts — Returns the published version of the hand-started pipeline, creating the pipeline and version when missing
src/server/tasks/ensure-company-in-workspace.ts — A linked company must be live in the caller's workspace
src/server/tasks/ensure-deadline-for-task.ts — A task can only link a deadline of its own workspace; when the task has a company, the deadline must be that company's
src/server/tasks/get-task-counts.ts — Counts of open tasks for the dock badge
src/server/tasks/get-task.ts — One task with its pipeline, company, owner and every stage (checklist and outcome included)
src/server/tasks/list-tasks.ts — Lists live tasks with filters and quick filters
src/server/tasks/load-task-refs.ts — Names for the company, owner and pipeline of a set of tasks, loaded with separate queries
src/server/tasks/load-task-stage-rows.ts — Stages of one task in order, each with its checklist and outcome
src/server/tasks/overdue-before.ts — The day before which a due date counts as overdue
src/server/tasks/pause-task.ts — Pauses a task that has not finished
src/server/tasks/pick-current-stage.test.ts — Tests for pickCurrentStage
src/server/tasks/pick-current-stage.ts — The first stage still open, in position order
src/server/tasks/propose-task-change.ts — Agent writes never change tasks directly: they create a PENDING Proposal for a person to approve
src/server/tasks/read-task-branches.ts — Reads the branches copied into a task stage
src/server/tasks/require-task-row.ts — Loads a live task row inside a transaction
src/server/tasks/resolve-branch-plan.test.ts — Tests for resolveBranchPlan
src/server/tasks/resolve-branch-plan.ts — Decides what follows a completed stage
src/server/tasks/resume-task.ts — Resumes a paused task
src/server/tasks/schemas.ts — Zod input schemas for the task services
src/server/tasks/stage-outcome-rules.test.ts — Tests for normalizeStageOutcome
src/server/tasks/stage-outcome-rules.ts — Checks and normalises the outcome given for a stage type
src/server/tasks/status.test.ts — Tests for deriveTaskStatus
src/server/tasks/status.ts — A task is COMPLETED when every stage is done or skipped, NOT_STARTED when none has moved, otherwise IN_PROGRESS
src/server/tasks/task-row-select.ts — Columns of a task row, used by list, detail and write services
src/server/tasks/task-transitions.test.ts — Tests for nextTaskStatus
src/server/tasks/task-transitions.ts — Returns the status a task moves to, or throws ValidationError when the move is not allowed
src/server/tasks/tick-checklist-item.ts — Ticks or unticks one checklist item of a stage
src/server/tasks/update-task.ts — Changes task details: title, description, company, owner, due date, priority and the linked deadline
src/server/tasks/upsert-stage-outcome.ts — Stores the one outcome of a stage
src/server/tasks/ensure-task-owner-member.ts — Checks a task owner is a member of the workspace
