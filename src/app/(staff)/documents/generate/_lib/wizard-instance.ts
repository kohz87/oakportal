/** One wizard on the screen. asked: which reading of the page it was last compared with; draft: the draft of the address it was opened at. */
export type WizardInstance = { n: number; asked: string; draft: string | null };

// Which wizard the page shows after it was read again. The same one while the address names its own draft: the one it was opened with, or the one it has been saved as since (own), also
// when that is gone because its documents were made. Any other address, and "Generate documents" pressed once more, starts one anew.
export function wizardInstance(now: WizardInstance, page: { asked: string; draft: string | null }, own: string | null): WizardInstance {
  if (page.asked === now.asked) return now;
  return page.draft === (own ?? now.draft) ? { ...now, ...page } : { n: now.n + 1, ...page };
}
