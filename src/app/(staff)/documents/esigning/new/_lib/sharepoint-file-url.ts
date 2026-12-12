// The address of a SharePoint file's PDF for the preview link. Empty IDs are left out of the address.
export function sharePointFileUrl(input: { envelopeId: string | null; companyId: string | null; itemId: string }): string {
  const params = new URLSearchParams();
  if (input.envelopeId) params.set("envelopeId", input.envelopeId);
  if (input.companyId) params.set("companyId", input.companyId);
  params.set("itemId", input.itemId);
  return "/documents/esigning/new/sharepoint-file?" + params.toString();
}
