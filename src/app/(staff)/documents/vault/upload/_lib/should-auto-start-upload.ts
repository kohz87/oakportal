// Picked files start sending on their own only once a client is chosen, and only when they can go together (a merge batch
// over the size limit waits). Otherwise they wait behind Start upload, so nothing is filed or read by AI without the client named.
export function shouldAutoStartUpload(companyId: string, mergeTooBig: boolean): boolean {
  return companyId !== "" && !mergeTooBig;
}
