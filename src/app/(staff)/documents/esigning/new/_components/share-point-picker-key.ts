// The React key of the SharePoint picker: the company only. The folder trail and ticks start again when the company changes, but not when the first document
// is added and the envelope is saved (the browsing root is the same before and after).
export function sharePointPickerKey(companyId: string | null): string {
  return companyId ?? "";
}
