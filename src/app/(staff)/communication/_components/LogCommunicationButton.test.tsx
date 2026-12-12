import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LogCommunicationButton } from "./LogCommunicationButton";

vi.mock("./LogCommunicationForm", () => ({ LogCommunicationForm: () => null }));

// The class attribute of the first button in the markup.
function buttonClass(html: string): string {
  return /<button[^>]*class="([^"]*)"/.exec(html)?.[1] ?? "";
}

describe("LogCommunicationButton", () => {
  it("is a small button labelled Log a call or note by default", () => {
    const html = renderToStaticMarkup(<LogCommunicationButton companyId="co-1" />);
    expect(buttonClass(html)).toContain("btn sm");
    expect(html).toContain("Log a call or note");
  });

  it("is not small when size is md, as in the communication page head", () => {
    const html = renderToStaticMarkup(<LogCommunicationButton companyId="co-1" size="md" />);
    expect(buttonClass(html)).toContain("btn");
    expect(buttonClass(html)).not.toMatch(/\bsm\b/);
  });

  it("renders nothing when there are no companies and no company id", () => {
    expect(renderToStaticMarkup(<LogCommunicationButton />)).toBe("");
  });
});
