// Where the signed copies of an envelope will be filed, as the filing job decides it: a company with a linked folder goes to its folder (the path from the clients folder) › Signed
// documents › the year of completion (the year now is the best guess), any other envelope to Ad hoc signing › year.
export function filingFolderText(input: { companyId: string | null; linkedFolders: Record<string, string>; year: number }): string {
  const folder = input.companyId ? input.linkedFolders[input.companyId] : undefined;
  return folder ? folder + " › Signed documents › " + input.year : "Ad hoc signing › " + input.year;
}
