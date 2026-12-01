// What each stage means, shown in the confirmation before a company is moved to it. Dormant and Ceased get the stronger wording.
export const STAGE_CHANGE_NOTES: Record<string, string> = {
  PROSPECT: "A prospect is a company we are talking to but have not started work for.",
  ONBOARDING: "Onboarding means we are setting the company up as a client.",
  ACTIVE: "Active means we are doing work for this company now.",
  DORMANT: "Dormant means the company is no longer being actively served. Check that nothing is still due before you move it here. You can move it back to Active later.",
  CEASED: "Ceased means we have stopped acting for this company. Use it only when the relationship has ended. Check open work, services and deadlines first. You can move it back later, but the team will see this change in the history.",
};

// The stages that need the stronger, red confirmation.
export const STRONG_STAGE_CHANGES: readonly string[] = ["DORMANT", "CEASED"];
