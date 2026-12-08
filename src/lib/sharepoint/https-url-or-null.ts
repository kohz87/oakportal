// An address from SharePoint is only ever shown as a link when it is https (a stored value is not trusted to be a safe link).
export function httpsUrlOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}
