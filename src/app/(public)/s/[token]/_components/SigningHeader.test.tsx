import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SigningHeader } from "./SigningHeader";

describe("SigningHeader", () => {
  const base = {
    title: "Share transfer",
    from: "From Mei Ling Tan · Kopi Lane Pte",
    progress: { done: 2, total: 5 },
    action: { kind: "next", label: "Next field" },
    busy: false,
    onAction: () => undefined,
  };

  it("shows the title, who it is from, and how many are done", () => {
    const html = renderToStaticMarkup(<SigningHeader {...base} />);
    expect(html).toContain("Share transfer");
    expect(html).toContain("From Mei Ling Tan");
    expect(html).toContain("2 of 5 done");
    expect(html).toContain("Signing progress");
  });

  it("names the one primary action as it stands", () => {
    expect(renderToStaticMarkup(<SigningHeader {...base} />)).toContain("Next field");
    const finish = renderToStaticMarkup(<SigningHeader {...base} action={{ kind: "finish", label: "Finish signing" }} />);
    expect(finish).toContain("Finish signing");
  });

  it("says Finishing and is off while the form posts", () => {
    const html = renderToStaticMarkup(<SigningHeader {...base} busy />);
    expect(html).toContain("Finishing…");
    expect(html).toContain("disabled");
  });

  it("leaves out the progress when nothing is required", () => {
    const html = renderToStaticMarkup(<SigningHeader {...base} progress={{ done: 0, total: 0 }} />);
    expect(html).not.toContain("done");
    expect(html).not.toContain("Signing progress");
  });

  it("puts the menu after the action", () => {
    const html = renderToStaticMarkup(<SigningHeader {...base} menu={<span>MENU</span>} />);
    expect(html.indexOf("Next field")).toBeLessThan(html.indexOf("MENU"));
  });

  it("shows a connection or form problem inside the sticky header", () => {
    const html = renderToStaticMarkup(<SigningHeader {...base} notice="No connection." />);
    const header = html.slice(html.indexOf("<header"), html.indexOf("</header>"));
    expect(header).toContain('role="alert"');
    expect(header).toContain("No connection.");
  });

  it("keeps the full title on hover, since a long one is cut", () => {
    expect(renderToStaticMarkup(<SigningHeader {...base} />)).toContain('<h1 title="Share transfer">');
  });

  it("says signed when the signer only signs, and names the primary button so the guide can point to it", () => {
    const html = renderToStaticMarkup(<SigningHeader {...base} noun="signed" />);
    expect(html).toContain("2 of 5 signed");
    expect(html).toContain('id="sgn-primary"');
  });
});
