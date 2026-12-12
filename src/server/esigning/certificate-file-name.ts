// The file name of an envelope's certificate, as the completion mail lists it.
export function certificateFileName(certificateId: string): string {
  return "Certificate " + certificateId + ".pdf";
}
