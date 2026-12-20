import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ResolveAiWarningButton } from "./ResolveAiWarningButton";
vi.mock("../actions/resolve-ai-warning-action", () => ({ resolveAiWarningAction: async () => ({ ok: true }) }));

describe("ResolveAiWarningButton", () => {
  it("renders the Resolve warning button", () => {
    const html = renderToStaticMarkup(<ResolveAiWarningButton formId="f1" submissionId="s1" />);
    expect(html).toContain("Resolve warning");
  });

  it("keeps the confirm step closed until someone asks for it", () => {
    const html = renderToStaticMarkup(<ResolveAiWarningButton formId="f1" submissionId="s1" />);
    expect(html).not.toContain("Why can this warning be cleared?");
  });
});
