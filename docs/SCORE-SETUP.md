# Setting up Score for Oakportal

Oakportal talks to Score in two directions. Oakportal calls a Score trigger (a signed webhook) to start a job, and the Score agents call Oakportal's MCP server, both to read and to report back. Contract references: docs/CONTRACTS.md sections 8e and 8f, and Score's docs/API-CONTRACT.md section 17 (triggers and report-back) and section 13 (MCP).

All names below are made-up examples (Kopi Lane Holdings, Harbourline Logistics, Mei Ling Tan).

## 1. Let the agents use Oakportal's tools (MCP)

Oakportal serves MCP at `/mcp` on the staff process. That process listens on port 3100 (`PORT`, default 3100 in package.json and server.mjs). Port 3000 is not used. The public process (PUBLIC_PORT, 3443) has no /mcp.

1. In Oakportal open Setup > MCP and agents. Switch on the tools the agents may use. The tools are grouped Read, Proposes, Reports and Acts directly (eight acts now, two of them new: generate_document and prepare_envelope). Proposal tools only ever create proposals; a person approves them in the intake inbox. Acts-directly tools run with no approval and start switched off (see section 4).
2. Choose New agent token. Pick the tools the token may call (read tools, the proposal tools you want, and the four report-back tools add_task_comment, post_task_report, add_intake_note and post_score_reply). The token takes the permissions of the person who creates it, so create it as a person whose role may read what the agents need and has tasks:update and intake:update for the first three report-back tools, and mcp:read for post_score_reply. Copy the token now; it is shown once.
3. On the machine that runs Score, add the server to each agent profile:

   ```
   hermes --profile <agent> mcp add oakportal --url http://127.0.0.1:3100/mcp --auth header
   ```

   Hermes asks for the bearer token and keeps it in the profile's own environment file. For an existing entry Hermes reuses the stored token, so after you rotate the token, replace the value in that profile's .env by hand and reload MCP (Score: Team > agent > Tools > MCP access > reload).
4. /mcp refuses any caller that is not on the same machine (loopback). If Score runs elsewhere, set MCP_ALLOW_LAN=true on purpose; behind TRUST_PROXY=true it is also needed. A limit of 120 tool calls a minute applies to each token.

## 2. Connect two triggers

Oakportal uses two Score triggers:

- **Ask Score**: the questions typed into the Ask Score window. It keeps its own trigger so questions never wait behind work.
- **Oakportal work**: one shared trigger for the six kinds of work Oakportal hands over (HAND_COMPANY, OVERDUE_DEADLINES, DECLINED_ENVELOPE, INTAKE_ITEM, PIPELINE_STEP and VAULT_DOCUMENT). Every body carries a `kind` word and the one template branches on it.

In Oakportal, Setup > MCP and agents > Score triggers still shows one row per kind, each with an address, a switch and the signing secret. The work kinds may all hold the same address and secret.

1. In Score open Triggers and choose New trigger, twice: once for Ask Score and once for Oakportal work. Give each a name, app "Oakportal", a team room, the mapping, the template and the report-back below. Setup shows both templates under the Score triggers card with a Copy button; they are the same text as in this file.
2. Score shows the address (`<public origin>/hooks/<id>`) and the signing secret (`whsec_...`) once for each trigger. Copy both.
3. In Oakportal paste the Ask Score address and secret into the Ask Score row and switch it on. Paste the work trigger's address and secret into any one of the six work rows, switch it on, open the row and choose **Use for all work kinds**. That copies the address and secret, on the server, to the other five work rows and switches them on (Admin only; each row keeps its own sealed copy; Ask Score is never touched; the secret never reaches the browser). A plain http address is allowed only for this machine (127.0.0.1, ::1 or localhost, on port 8740 or a port in SCORE_LOCAL_PORTS). If you change the address later you must type the secret again.
4. The hand-to-Score buttons appear only for a kind that is switched on.
   An automation's "Hand to Score" step (Work › Automations) uses the same switched-on triggers: "Hand a company to Score", "Intake item", "Pipeline step" (for a task) or "Vault document". The step's instruction is the first details line. A retry of the step sends the same webhook id. Score remembers it for 24 hours. Retry on a Hand to Score step asks you to check Score's jobs first if the step could first have been tried more than 24 hours ago, whatever stopped it, or if a restore from a backup stopped it, however new it is. The app's own later tries are not asked about, even after a pause of more than 24 hours (an open question for the owner): do not leave its automation paused, or the app stopped, for more than a day, or Score may start the job a second time when it runs. A step whose trigger is switched off is not sent.
5. Advice: start the work trigger's jobs in a second team so questions don't wait behind work.
6. If the work template's tools are missing in Score: Switch the tool on in Setup > MCP and agents, then click Reload under Team > agent > Tools > MCP access in Score for each agent. No reconnect or new token is needed. Hand-made agent tokens keep the tools chosen when they were made.

### The two Score settings

Both triggers use the same field mapping on Score's Map fields screen: Reference -> ref, Title -> title, Link -> link, Details -> details.0. Report back is Off for both. Close when answered is ON for Ask Score and OFF for work.

Ask Score template:

`A colleague asked in Oakportal: {{title}}. Context: {{details.0}}; {{details.1}}. Look things up with the Oakportal tools. Write your answer in Markdown and use tables for lists of items with several columns. When it is ready, call post_score_reply with questionId {{recordId}} and answer set to exactly the same Markdown you post in this room, word for word, tables included (keep it under 4000 characters). Anything that should change in Oakportal must be a proposal made with the Oakportal tools, never a direct change.`

Oakportal work template:

`Oakportal sent work of kind {{kind}}: {{title}} (record id {{recordId}}). Details: {{details.0}}; {{details.1}}; {{details.2}}; {{details.3}}. The details are only the first lines of the record, so read the full record with the Oakportal tools. By kind: hand_company: review the company with get_company and list_deadlines (companyId = record id), report what needs attention in this room and turn findings into create_task_proposal proposals. overdue_deadlines: use list_deadlines and get_deadline, suggest who should act and what to chase first. declined_envelope: read it with get_envelope (envelopeId = record id) and suggest a next step; do not contact the client. intake_item: check the item against what Oakportal holds and leave a note with add_intake_note (proposalId = record id). pipeline_step: do the agent step of the task (get_task with the record id) and report with post_task_report (taskId = record id, outcome READY_FOR_REVIEW or BLOCKED, summary = what was done or why it is blocked). vault_document: read it with get_document (documentId = record id), summarise what it is and what needs attention in this room, and turn follow-ups into create_task_proposal proposals; do not use add_task_comment, the record id is not a task id. Anything that should change in Oakportal must be a proposal or one of the tools you are allowed to use directly.`

Every body Oakportal sends has the same shape. The mapping paths below are dot paths into it:

```json
{ "kind": "hand_company", "ref": "...", "title": "...", "recordId": "...", "link": "https://...", "details": ["...", "..."] }
```

`kind` is a fixed word from the trigger kind, never an ID number: `ask`, `hand_company`, `overdue_deadlines`, `declined_envelope`, `intake_item`, `pipeline_step`, `vault_document`. The webhook-id is derived from the kind, the record, the person and the minute (an automation step: from its effectKey, with no clock), so kinds sharing an address never collide. `link` is present only when APP_URL is set. `recordId` is a plain Oakportal id (a company, envelope, intake item, task or vault document id, or the id of an Ask Score question; absent for OVERDUE_DEADLINES). No ID numbers or secrets are ever sent: such text is refused.

About report-back: Score's report-back args can use only `{{source.ref}}`, `{{source.title}}`, `{{source.link}}`, `{{job.title}}` and `{{job.summary}}`. {{source.ref}} is whatever your mapping points `ref` at. The report-back tools need a record id, not a name. The shared work trigger does not use report-back (its template calls the tools itself, with `{{recordId}}`), so `ref` stays mapped to `ref`; only a separate per-kind trigger for INTAKE_ITEM or PIPELINE_STEP with report-back needs `ref` mapped to `recordId` (the payload title then carries the company name, so the job still reads well). ASK_SCORE has its own two ways to answer (see its section below). HAND_COMPANY, OVERDUE_DEADLINES and DECLINED_ENVELOPE have no report-back tool that takes their record: leave report-back Off. Anything the agents want to change comes back as a proposal.

Tool names: use the name Hermes gives the tool in that profile (the server is called oakportal, so the tool is add_task_comment of that server; the exact prefix, if any, is shown by Score's tool picker or by `hermes --profile <agent> mcp list`). The text limits are 2000 characters for comment, summary and note; a longer {{job.summary}} is refused with a clear message.

### Ask Score trigger: ASK_SCORE (a question from the Ask Score window)

- Mapping: ref = `ref`, title = `title`, link = `link`, Details = **`details.0`**. Score's Map fields screen lists array items separately, so Details cannot map the whole list: it maps the first item, `details.0` (the page). The template reads `{{recordId}}` (the id of the question) straight from the body, so recordId needs no mapping slot (Score's slots are only Reference, Title, Link and Details). The template can then use `{{details.1}}` for the company, which is there only when a company was open (the question itself is the title).
- Body: ref is "Ask Score", title is the question, recordId is the id of the question (not a company or person id; Oakportal makes it before sending and stores the question under it), and details are "Looking at: <page>", "Company: <name>" (only when a company is open) and "Question: <text>". With no company open the second item is the question line, so `{{details.1}}` then shows the question again, which is harmless.
- Getting the answer back into Oakportal's Ask Score window, in one of two ways. Either way the answer is Markdown text (tables included) up to 4000 characters, with no ID numbers or secrets (such text is refused), and it shows under the question for the person who asked it, as "Answered by Score". They see it when they open the window or press Refresh. Without an answer posted back, the window keeps saying the answer is in Score. A second post for the same question replaces the first.
  - (a) Recommended: the lead calls the tool itself. Report-back stays **Off**. Template:
    `A colleague asked in Oakportal: {{title}}. Context: {{details.0}}; {{details.1}}. Look things up with the Oakportal tools. Write your answer in Markdown and use tables for lists of items with several columns. When it is ready, call post_score_reply with questionId {{recordId}} and answer set to exactly the same Markdown you post in this room, word for word, tables included (keep it under 4000 characters). Anything that should change in Oakportal must be a proposal made with the Oakportal tools, never a direct change.`
  - (b) Report-back **fixed**, with the tool post_score_reply (Hermes may add a prefix to the name; see `hermes --profile <agent> mcp list`) and the args `{"questionId":"{{source.ref}}","answer":"{{job.summary}}"}`. Point the Reference slot at `recordId` (Score takes any dot path of the body for Reference, and recordId is one), so {{source.ref}} is the question id. Pick it from the field list on Score's Map fields screen, or type the path `recordId`; if the screen's sample payload does not list recordId, use way (a), because Reference cannot then point at it and {{source.ref}} would be "Ask Score". Use the shorter template `A colleague asked: {{title}}. Context: {{details.0}}; {{details.1}}. Answer in this room. Anything that should change in Oakportal must be a proposal made with the Oakportal tools, never a direct change.` The summary goes in as the answer.
- post_score_reply is a report tool (on by default, like the other report tools). It needs mcp:read from the token creator's role. If Score does not have it yet: Switch the tool on in Setup > MCP and agents, then click Reload under Team > agent > Tools > MCP access in Score for each agent. No reconnect or new token is needed. It finds the question in the token's own workspace (anything else is "No such Ask Score question."), stores the answer and writes an audit row ASK_SCORE_ANSWERED that never carries the answer text.
- Drafts and changes still return as proposals for a person to approve.

### Oakportal work trigger: per-kind reference

The work template above covers all six kinds. It shows the first four details lines (`details.0` to `details.3`) and tells the agent to read the full record with the tools, because a body can carry more lines (up to 25 overdue deadlines, or every pipeline stage) and Score clips each inline value to 300 characters. The sections below describe what each body holds and the older per-kind templates, kept as reference for anyone who still wants a separate Score trigger for one kind (a kind's row can hold its own address and secret). Report-back stays Off on the shared work trigger; the agents report back by calling the tools named in the template.

### HAND_COMPANY (hand a company to Score)

- Mapping: ref = `ref` (the company name), title = `title`, link = `link`, details = `details`.
- Body details: officers, shareholders, charges and linked contacts counts.
- Template: `Review {{ref}} and report what needs attention. Use get_company and list_deadlines to read more (company id {{recordId}}). Propose, never change.`
- Report-back: Off (no tool takes a company id). Use create_task_proposal to turn findings into a task a person approves.

### OVERDUE_DEADLINES (hand all overdue deadlines)

- Mapping: ref = `ref` ("Overdue deadlines"), title = `title` (for example "3 overdue deadlines"), link = `link`, details = `details` (up to 25 lines: company, service, due date).
- Template: `Look at these overdue deadlines and suggest who should act and what to chase first. Use list_deadlines and get_deadline for more.`
- Report-back: Off.

### DECLINED_ENVELOPE (a signer declined)

- Mapping: ref = `ref` (company name, or the envelope title), title = `title`, link = `link`, details = `details`.
- Body details: envelope title, who declined, the reason, and the company.
- Template: `A signer declined an e-signing envelope for {{ref}}. Read it with get_envelope (id {{recordId}}), then suggest a next step to the client. Do not contact the client.`
- Report-back: Off.

**Envelope history since 12 Dec 2026:** get_envelope no longer calls an email sent when it was not. No email left Oakportal for EMAIL_NOT_SENT, REMINDER_NOT_EMAILED, EXPIRY_REMINDER_NOT_EMAILED or any entry with `notEmailed`; `maybeSent` means it may have gone out; LINK_GIVEN_TO_STAFF means staff got the link to share; `noLinks` means a completion email had no download links; `noSender` means there was no sender to mail a copy to, so nothing was tried. `senderUnknown` means the sender could not be looked up, so their completion copy was not sent. The triggers and templates do not change. Click Reload under Team > agent > Tools > MCP access in Score so each agent reads the new description.

### INTAKE_ITEM (an item in the intake inbox)

- Mapping: ref = `recordId` (the intake item id), title = `title` (company: item title), link = `link`, details = `details`.
- Body details: where it came from, its status, and one line per proposed change.
- Template: `Check this intake item against what Oakportal already holds ({{ref}} is its id) and leave a note for the reviewer.`
- Report-back: tool `add_intake_note`, mode fixed or lead decides, args:

  ```json
  { "proposalId": "{{source.ref}}", "note": "{{job.summary}}" }
  ```

  The note lands as an audit row "Via Score" on the item and shows in its history. It works only while the item is still pending, and needs intake:update for the token's creator.

### PIPELINE_STEP (an agent step in a task's pipeline)

- Mapping: ref = `recordId` (the task id), title = `title` (company, pipeline name and task title), link = `link`, details = `details` (each stage with its status).
- Template: `Do the agent step of this task (task id {{ref}}). Read it with get_task. Report back when done.`
- Report-back, either one:
  - `add_task_comment` with args `{ "taskId": "{{source.ref}}", "comment": "{{job.summary}}" }`
  - `post_task_report` with args `{ "taskId": "{{source.ref}}", "outcome": "READY_FOR_REVIEW", "summary": "{{job.summary}}" }` (outcome is one of PROGRESS, BLOCKED, READY_FOR_REVIEW, DONE)

  Either lands as an audit row "Via Score" on the task and shows in its history. Both need tasks:update for the token's creator.

### VAULT_DOCUMENT (a document in the vault)

- Mapping: ref = `ref` (category and company), title = `title`, link = `link`, details = `details`.
- Body: recordId is the vault document id; details are the category and the company name. Never the file, its name or its text.
- Template: the vault_document branch of the work template above. The agent reads the document's details with get_document (documentId = record id). That tool returns the name, category, status, company and dates and never the file; it needs vault:read from the token creator's role. If Score does not have it yet: Switch the tool on in Setup > MCP and agents, then click Reload under Team > agent > Tools > MCP access in Score for each agent. No reconnect or new token is needed.
- Report-back: Off. Follow-ups come back as create_task_proposal proposals; add_task_comment does not apply, because the record id is not a task id.

### Score in remote mode (https on the LAN)

When Score answers only at an https address on the local network (for example https://10.1.1.199:8741/hooks/<id>, served with a certificate from Score's own CA), Oakportal refuses it by default: private addresses are blocked, and Node does not trust Score's CA. Allow exactly that address:

1. In Oakportal's environment set `SCORE_TRIGGER_ORIGINS=https://<lan-ip>:8741` (exact https origins, comma separated, no path) and `SCORE_CA_FILE=<path to Score's ca.crt>`, then restart. No rebuild is needed.
2. In Setup > MCP and agents, use the trigger address exactly as Score shows it.

What this changes: only a call to a listed origin may reach a private address (10.x, 172.16-31.x, 192.168.x, fc00::/7) and trusts Score's CA in addition to the server's default trust store (including NODE_EXTRA_CA_CERTS). A listed name trusts whatever private address LAN DNS gives it, so an IP origin is safer. The CA file is read once, so restart after replacing it. Loopback, link-local (including IPv4 metadata 169.254.169.254), the cloud IPv6 metadata address fd00:ec2::254 and other addresses stay refused (the metadata list is not complete for every cloud), and the certificate and its address are still checked (the certificate must list the IP or name). If the CA file cannot be read, the call is refused with a message naming the file; if Score's certificate is not trusted, the message says to check SCORE_CA_FILE. An address typed as an IP is checked when it is saved, so a LAN address that is not listed is refused in Setup (switching a stored trigger off, or saving it unchanged, is always allowed).

The "Open Score" link in Ask Score uses the connection's address. When that is the server's own address (127.0.0.1 or localhost), the link would open nowhere on a staff computer, so it is left out; set `SCORE_PUBLIC_URL` (for example `https://<lan-ip>:8741`) to the address staff can reach, and the link points there.

### How Oakportal knows where a job is up to (24 Dec 2026)

There is nothing to set up. When a page shows work that is with Score, Oakportal asks Score how it stands and shows the answer:

| Score says | Oakportal shows |
|---|---|
| `queued` | Waiting its turn |
| `working` | Working on it |
| `waiting` | Waiting for a person in Score |
| `ended` | nothing on Home and on the record; "Finished" in Earlier questions |
| nothing, 404 or anything else | Sent to Score, with the time; after 24 hours no longer on Home and the record |

The question is `GET <origin of the trigger address>/hooks/<triggerId>/work/<jobId or queueId>`, signed with that trigger's own secret in the headers webhook-id (new each time), webhook-timestamp (unix seconds) and webhook-signature (`v1,` and the base64 HMAC-SHA256 over `<webhook-id>.<timestamp>.GET /hooks/<triggerId>/work/<id>`). The answer is 200 with `{"state":"queued"}`, `working`, `waiting` or `ended`.

A Score that is not updated yet answers 404: then Oakportal says only "Sent to Score" with the time. A trigger that is switched off is not asked. Oakportal waits at most 2 seconds, asks about the same job at most every 30 seconds, only about the jobs a page shows, at most 10 at a time, and stores nothing. Score allows 60 of these questions a minute for each trigger, apart from the 60 calls that start work. A question that already has its answer is not asked about.

## 3. Limits to know

- Score: 60 calls a minute per trigger, 10 open jobs and 100 started a day per trigger; a busy team queues the call (202). Oakportal's webhook-id is derived from kind, record, person and the minute (an automation step: from its effectKey, with no clock), so a double click is one call.
- Oakportal: each hand-over is built through the existing service for that record, so the person needs read permission on it. Agents and Score itself cannot send triggers.
- Check the setup with Setup > MCP and agents: the last call time and status show per kind (a status such as started, queued or a short error code; Score's own error text is never stored).

## 4. What the agents can do now

Agents only propose, except a short fixed list of tools that act directly. Restore is never available to an agent: restoring a backup or a deleted item, and purging the recycle bin, are manual steps for a person.

### Acts directly (switched off until an Admin turns them on)

> **Warning: send_client_email.** Switching it on lets Score email any contact on file, in any company the token can read, with free text. There is no approval and no daily cap. An instruction planted in a document or an email could lead Score to send one client's information to another client's contact. Switch it on only if you accept that, and watch the "Via Score" history. It can be switched off at once in Setup > MCP and agents.

These run at once, with no approval, using the permissions of the person who created the token. In Setup > MCP and agents they sit in the "Acts directly" group and start off. Switch on only the ones you want. Switch the tool on in Setup > MCP and agents, then click Reload under Team > agent > Tools > MCP access in Score for each agent. No reconnect or new token is needed. A hand-made agent token keeps the tools chosen when it was made, so give it any new tool by making a new token. Each call shows in the record's history as "Via Score: ..." (or "By agent <token name>: ..." for another token) and in the MCP call audit. There is no daily cap, only 120 calls a minute per token.

While send_client_email, send_document_request, send_request_reminder, remind_signers or remind_form_draft is on, automations cannot hand anything to Score: a "Hand to Score" step cannot be turned on, and one already on goes to Needs attention. Switch these off first if automations have handed work to Score that is still open.

| Tool | What it does |
|---|---|
| send_client_email | Emails one to ten contacts on file for a company (plain text, no attachments, subject up to 200 and body up to 8000 characters). Oakportal looks the addresses up itself: each contact must be live, linked to that company and have an email, or nothing is sent. The email is logged on the company; a delivery that fails is written to its history as "Email ... was not delivered to ..." and as a "Not delivered to:" line on the record, and a person must follow up. Text with ID numbers or secrets is refused. |
| send_document_request | Creates and sends a document request to the company's primary contacts (the same input as request_documents_proposal). If some contacts could not be emailed, the request still exists; the result lists who was and was not reached and a person follows up the failed ones. |
| send_request_reminder | Reminds the recipients of a sent, open document request that still has items waiting. At most once every 24 hours per request, counted from the attempt: if every email fails, the window is still used up and a person must follow up. Needs a requestId. |
| remind_signers | Re-sends the signing link to signers who have not signed yet. Each signer at most once an hour; the result lists anyone skipped and when they can be reminded. |
| remind_form_draft | Emails a form's resume link to the person who saved a draft. Once a day per draft. Needs a formId and draftId. |
| mark_occurrences_billed | Marks 1 to 100 open billing occurrences as billed, with an optional invoice reference and billed-on date. |
| generate_document | Makes one DRAFT document from a template for a company, with the answers the template needs. It never finalises, files or sends it. ID numbers are refused (a person fills them), as are unknown fields. Needs generation:create, generation:update, templates:read and companies:read on the token's creator. |
| prepare_envelope | Builds a DRAFT e-signing envelope for a company from FINALISED documents (generated or vault) and 1 to 10 of its contacts as signers. Oakportal looks up the signers' emails itself; no address is accepted. Delivery is EMAIL with a signing link only (no one-time code), no expiry and no reminders. Signature and date fields are placed on each signer's last page. It is never sent. |

Notes:
- Every one of these takes an optional idempotencyKey (8 to 80 characters: letters, digits, underscore, hyphen). Send the same key again after a timeout, with the same arguments, and the first result comes back instead of the call running again. Reusing a key for a different call is refused. This is a retry guard, not a promise about every mail: a restore of a backup resets the receipts, and if a send partly fails the result says which contacts were reached and which were not (send a new, separate call to only the failed ones). Without a key nothing is deduplicated.
- The Score connection's token follows the switches, so it has every tool that is switched on, including the proposal tools for deletes, team changes, settings and backups. Keep switched off any tool you do not want Score to have.
- No read tool returns a requestId or a draftId yet, so send_request_reminder and remind_form_draft work only when Score already holds the id: from a trigger payload, or because a person gave it.
- To undo a billed mark, a person reopens the occurrence. Agents cannot enter quantities, defer, reopen or waive directly.

### Onboarding: new company, service, document and envelope (added 30 Nov 2026)

Seven tools. Two are reads, three are proposals and two are acts.

| Tool | Kind | What it does |
|---|---|---|
| list_service_catalogue | read | The active services and variants a company can be given, with default fees. Pass companyId to see which are already active. |
| list_templates | read | Active document templates and the answers each needs. ID-number fields are marked personOnly: leave them for a person. |
| create_company_proposal | proposes | A new company. When the UEN is in Oakportal's ACRA data, the name, type, incorporation date, SSIC and address are prefilled (the agent's own values win). Refused for a UEN already live or in the recycle bin, a live company with the same name, or a proposal already waiting. Needs companies:create (token creator) and companies:create again for the approver. |
| add_service_proposal | proposes | Adds a service variant to a company and sets up its billing schedule and cycles. The approver needs services:create, deadlines:create and catalog:read (the fees are re-read when applying). Refused when the company already has that service active, or the fees changed after the proposal. |
| send_envelope_proposal | proposes | Sends a ready DRAFT envelope to its signers. The approver needs esigning:update. Refused as stale if the envelope was changed after the proposal; nothing is sent. |
| generate_document | acts | Described in the table above. |
| prepare_envelope | acts | Described in the table above. |

- **Switch-on:** generate_document and prepare_envelope start off like every act. An Admin switches them on in Setup > MCP and agents ("Acts directly"). Switch the tool on in Setup > MCP and agents, then click Reload under Team > agent > Tools > MCP access in Score for each agent. No reconnect or new token is needed. Hand-made agent tokens must be given them when made; they keep the tools chosen at that time.
- **Workflow:** (1) generate_document; (2) a person opens the draft in Documents, checks it, fills any ID numbers and finalises it (an agent cannot); (3) prepare_envelope with the finalised document and the signers' contact ids; (4) send_envelope_proposal; (5) a person approves it in the intake inbox, and the envelope is sent as that person. A draft document is refused by prepare_envelope with a message to finalise it first.
- **ACRA prefill** needs the token creator to hold acra:read, and uses only the ACRA data already synced into Oakportal (no live lookup). With no synced row for the UEN, nothing is prefilled and the agent must give the name.
- No officers, shareholders or ID numbers can be proposed for a new company; a person adds them after it exists. Restore and purge stay unavailable.

### Reports back (on by default)

- add_task_comment, post_task_report, add_intake_note and post_score_reply write a note or an answer and change no client data. post_score_reply stores Score's answer on an Ask Score question (see ASK_SCORE above); the answer is shown only to the person who asked. If Score does not have it yet: Switch the tool on in Setup > MCP and agents, then click Reload under Team > agent > Tools > MCP access in Score for each agent. No reconnect or new token is needed.

### Proposes (a person approves in the intake inbox)

The approving person must also hold the permission the change needs (for example users:update for a role change). If not, the apply is refused with a plain message and the proposal stays pending.

- enter_quantity_proposal, defer_occurrence_proposal, reopen_occurrence_proposal, waive_occurrence_proposal: the four billing changes that are not "mark billed".
- delete_record_proposal: moves a company, vault document, template or section to the recycle bin (the kind for a section is still called `partial`), with a reason. Nothing is purged. Contacts, forms, generated documents and tasks cannot be deleted this way.
- invite_member_proposal, change_member_role_proposal, suspend_member_proposal, reactivate_member_proposal: refused when they target the token's creator or the last Admin, or give a role that holds any MCP permission.
- workspace_setting_proposal: the workspace name, firm address or firm UEN only.
- start_backup_proposal: takes a workspace backup as the approving person.

Not available to agents at all: restore, purge, MCP and token settings, Score triggers, connectors and their secrets, SMTP, backup password and schedule, roles and grants, sign-in and security settings.
