import type { RecipientLinkState } from "./esigning-action-state";

// Fetches one signer's link and copies it. "Copied" is said only when the clipboard accepted the text. When it refused, the link is
// handed back so the page can show it selected for copying by hand.
export async function copySignerLink(input: {
  name: string;
  fetchLink: () => Promise<RecipientLinkState>;
  copy: (text: string) => Promise<boolean>;
}): Promise<{ toast: string | null; error: string | null; manualUrl: string | null }> {
  const result = await input.fetchLink();
  if (!result.ok) return { toast: null, error: result.error, manualUrl: null };
  const copied = await input.copy(result.url);
  if (copied) return { toast: "Link for " + input.name + " copied", error: null, manualUrl: null };
  return {
    toast: "Could not copy. The link for " + input.name + " is selected below: copy it from there.",
    error: null,
    manualUrl: result.url,
  };
}
