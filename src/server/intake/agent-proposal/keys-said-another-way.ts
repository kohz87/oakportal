// Where a key that gets no row of its own is said instead. Each way is checked when the proposal is shown (isSaidAnotherWay): a value
// that is not really said there gets its row after all.
//   heading  its text is in the heading
//   field    one of the field rows holds the same value, now or incoming (or there is no value)
//   named    an id whose name the heading or a field label gives
//   blank    left out only when it is empty
//   company  "internal" is said by the Company row. The mark only lets a task belong to no company: the row then reads "None, an internal
//            task". With a company it does nothing: createTask checks it and stores nothing of it, and it has no say in who sees the task,
//            so a row "Internal: Yes" beside a company would promise something that is not so.
//   rows     the reading's own rows give it field by field (summarizeFinancialChanges)
//   check    a stamp the server made and compares at apply time; it means nothing to a person
//   inbox    the inbox's own notes on the item, not part of what the agent proposed
export type SaidWay = "heading" | "field" | "named" | "blank" | "company" | "rows" | "check" | "inbox";

const BLANK_TASK = { description: "blank", companyId: "blank", ownerId: "blank", dueDate: "blank", priority: "blank", deadlineOccurrenceId: "blank", pipelineVersionId: "blank" } as const;

// The written list, by what the proposal does ("*" is every proposal). A key that is not listed is always shown.
// Every proposal tool has its line here, an empty one when each of its keys gets a row; what a proposal without a line does is a row too.
export const KEYS_SAID_ANOTHER_WAY: Record<string, Record<string, SaidWay>> = {
  "*": {
    op: "heading",
    operation: "heading",
    flags: "inbox",
    applyResult: "inbox",
    autoAppliedFieldIds: "inbox",
    autoClaim: "inbox",
    linkedCompanyByAutomation: "inbox",
    linkedContactByAutomation: "inbox",
    linkedByAutomationName: "inbox",
    linkChangedByPerson: "inbox",
    contactChangedAfterCompanyLink: "inbox",
  },
  createTask: { title: "heading", internal: "company", ...BLANK_TASK },
  logCommunication: { subject: "heading", fromEmail: "blank", toEmails: "blank" },
  createCompany: { uen: "field", dedupeKey: "check", acraDataAsOf: "blank" },
  addService: { startDate: "field", engagementStartYearOfAssessment: "field", variantVersion: "check", feeDigest: "check", dedupeKey: "check" },
  taskStatusChange: { action: "named", fromStatus: "field", reason: "field" },
  changeMemberRole: { roleId: "named", fromRoleId: "named" },
  inviteMember: { roleId: "named" },
  assignTask: {},
  markDeadlineFiled: {},
  deleteRecord: {},
  suspendMember: {},
  reactivateMember: {},
  companyOfficer: { officerId: "named" },
  deferOccurrence: { occurrenceId: "named" },
  enterQuantity: { occurrenceId: "named", fromQuantity: "field" },
  reopenOccurrence: { occurrenceId: "named" },
  waiveOccurrence: { occurrenceId: "named" },
  mergeContacts: { matchingReasons: "blank", snapshot: "check" },
  createDocumentRequest: { fieldsVersion: "check" },
  sendEnvelope: { digest: "check", dedupeKey: "check" },
  startBackup: { name: "field" },
  updateWorkspaceSetting: { key: "named", from: "field" },
  // In a correction the patch itself is a row group: only the figures the reading's rows give are left out of it.
  financialUpdate: {},
  financialApprove: { expectedUpdatedAt: "check", snapshot: "rows" },
};
