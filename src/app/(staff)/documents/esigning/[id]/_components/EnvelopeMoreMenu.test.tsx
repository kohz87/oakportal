import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { EnvelopeMoreMenu } from "./EnvelopeMoreMenu";

vi.mock("@/components/ui", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/components/ui")>()),
  MoreMenu: ({ children }: { children: (close: () => void) => ReactNode }) => children(() => {}),
}));

describe("the envelope header menu", () => {
  it("previews the envelope as the signer", () => {
    const html = renderToStaticMarkup(<EnvelopeMoreMenu previewHref="/preview/envelope/e1?back=x" />);
    expect(html).toContain('href="/preview/envelope/e1?back=x"');
    expect(html).toContain("Preview as the signer");
  });

  it("is not shown when there is no signer to preview", () => {
    expect(renderToStaticMarkup(<EnvelopeMoreMenu previewHref={null} />)).toBe("");
  });
});
