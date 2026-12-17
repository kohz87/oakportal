import type { ReactElement, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SigningMenu } from "./SigningMenu";

describe("SigningMenu", () => {
  // The menu takes its items through a render prop; the test calls it and reads what it would show.
  function items(documents: { name: string; fileUrl: string }[], onDecline = vi.fn(), onFinishLater = vi.fn()) {
    const element = SigningMenu({ documents, onDecline, onFinishLater }) as ReactElement<{ children: (close: () => void) => ReactNode }>;
    return { html: renderToStaticMarkup(<>{element.props.children(() => undefined)}</>), onDecline };
  }

  it("offers the original as Download the original when there is one document", () => {
    const { html } = items([{ name: "Share transfer.pdf", fileUrl: "/s/t/documents/d1/file" }]);
    expect(html).toContain("Download the original");
    expect(html).toContain('href="/s/t/documents/d1/file"');
    expect(html).toContain('download="Share transfer.pdf"');
  });

  it("names each document when there are several", () => {
    const { html } = items([
      { name: "Share transfer.pdf", fileUrl: "/a" },
      { name: "Kopi Lane terms.pdf", fileUrl: "/b" },
    ]);
    expect(html).toContain("Download Share transfer.pdf");
    expect(html).toContain("Download Kopi Lane terms.pdf");
  });

  it("offers Finish later above Decline to sign", () => {
    const { html } = items([{ name: "a.pdf", fileUrl: "/a" }]);
    expect(html.indexOf("Finish later")).toBeGreaterThan(-1);
    expect(html.indexOf("Finish later")).toBeLessThan(html.indexOf("Decline to sign"));
  });

  it("offers Decline to sign as a plain button", () => {
    const { html } = items([{ name: "a.pdf", fileUrl: "/a" }]);
    expect(html).toContain("Decline to sign");
    expect(html).toContain('type="button"');
  });

  it("cuts each long file name to one line and keeps the full name on hover", () => {
    const name = "ZZ UX TEST a very long made-up agreement name that would wrap.pdf";
    const { html } = items([{ name, fileUrl: "/a" }, { name: "b.pdf", fileUrl: "/b" }]);
    expect(html).toContain('title="' + name + '"');
    expect(html).toContain('<span class="clip" title="Download ' + name + '">');
    expect(html.match(/class="btn sgn-menu-item"/g)).toHaveLength(4);
  });
});
