// The plain sentence for a second AI review on one form (DECISIONS 19).
export function aiReviewRivalMessage(rivalName: string): string {
  return "Another automation already runs AI review on this form: " + rivalName + ". Turn that one off first.";
}
