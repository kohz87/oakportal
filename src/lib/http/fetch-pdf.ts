const FAILED = "The PDF could not be made. Try again.";

// Has the server make a PDF and answers with the address it is opened at, or with why there is none, in the server's words. The server keeps it under an address of its own (keep-preview.ts), so it is made once, has its file name and can be loaded again.
// form: what is on the screen, to be printed in place of what is stored.
export async function fetchPdf(href: string, form: Readonly<Record<string, string>> = {}): Promise<{ url: string } | { error: string }> {
  try {
    const answer = await fetch(href, { method: "POST", body: new URLSearchParams(form) });
    const kept = answer.status === 201 && answer.headers.get("location");
    if (kept) return { url: kept };
    if (answer.redirected) return { error: "You are signed out. Sign in again in another tab, then try again." };
    return { error: (answer.headers.get("content-type")?.startsWith("text/plain") && (await answer.text()).trim()) || FAILED };
  } catch {
    return { error: "Couldn't reach the server. Check your connection and try again." };
  }
}
