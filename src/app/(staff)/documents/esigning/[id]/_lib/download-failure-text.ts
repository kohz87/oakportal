const TEXT: Record<string, string> = {
  denied: "You do not have access to these files.",
  "not-ready": "The files are not ready to download yet.",
  failed: "The zip could not be made. Try again, or download the files one at a time.",
};

// What to say after "Download all" came back without a zip; null when it did not.
export function downloadFailureText(reason: string | string[] | undefined): string | null {
  return typeof reason === "string" && Object.hasOwn(TEXT, reason) ? (TEXT[reason] ?? null) : null;
}
