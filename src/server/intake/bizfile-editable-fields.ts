// The details of a new company read from a BizFile that the person may correct on the review screen before creating it.
// The UEN is not one of them: it names the item and guards against duplicates, so a wrong UEN means discarding the item.
export const BIZFILE_EDITABLE_FIELDS = [
  "newCompany.name",
  "newCompany.entityType",
  "newCompany.status",
  "newCompany.incorporationDate",
  "newCompany.registrationDate",
  "newCompany.primarySsicCode",
  "newCompany.primarySsicDescription",
] as const;
