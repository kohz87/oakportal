import type { DocumentAt } from "./document-at";

// The document a name of documentAtKey stands for.
export function documentOfKey(name: string): DocumentAt {
  const [companyId = "", templateId = ""] = name.split("|");
  return { companyId, templateId };
}
