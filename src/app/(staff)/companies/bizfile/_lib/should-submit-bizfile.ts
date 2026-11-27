// A BizFile is sent only when it has a company and a file: a file chosen first waits, and choosing the company sends it.
export function shouldSubmitBizfile(companyId: string, hasFile: boolean): boolean {
  return companyId !== "" && hasFile;
}
