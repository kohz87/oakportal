// The file name of a signed copy, as the completion mail lists it: "Lease.pdf" becomes "Lease (signed).pdf".
export function signedCopyName(fileName: string): string {
  return fileName.replace(/\.pdf$/i, "") + " (signed).pdf";
}
