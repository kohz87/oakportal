// The route that serves one original document of an envelope, for the page canvas and previews.
export function envelopeFileUrl(envelopeId: string, envelopeDocumentId: string): string {
  return "/documents/esigning/" + envelopeId + "/documents/" + envelopeDocumentId + "/file";
}
