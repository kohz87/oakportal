// "Preview as the signer": the preview page, told to come back to this envelope's page, which keeps its own return address.
export function envelopePreviewHref(envelopeId: string, backHref: string | null): string {
  const here = "/documents/esigning/" + envelopeId + (backHref ? "?back=" + encodeURIComponent(backHref) : "");
  return "/preview/envelope/" + envelopeId + "?back=" + encodeURIComponent(here);
}
