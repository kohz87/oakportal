export interface AskScoreSavedPage {
  path: string;
  title: string;
  companyId: string | null;
}

// The page a question was asked from, as saved in its row (a retry sends this, not what the browser posts).
export function readAskScorePageContext(pageContext: unknown): AskScoreSavedPage | null {
  if (typeof pageContext !== "object" || pageContext === null || Array.isArray(pageContext)) return null;
  const fields = pageContext as Record<string, unknown>;
  if (typeof fields.path !== "string" || fields.path === "") return null;
  return {
    path: fields.path,
    title: typeof fields.title === "string" ? fields.title : "",
    companyId: typeof fields.companyId === "string" && fields.companyId !== "" ? fields.companyId : null,
  };
}
