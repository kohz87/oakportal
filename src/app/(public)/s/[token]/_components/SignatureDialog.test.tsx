import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignatureDialog } from "./SignatureDialog";

describe("SignatureDialog", () => {
  const base = {
    open: true,
    kind: "signature" as const,
    current: "",
    count: 1,
    filled: false,
    others: 0,
    suggestion: "MLT",
    onUse: vi.fn(),
    onClear: vi.fn(),
    onRemove: vi.fn(),
    onClose: vi.fn(),
  };

  it("is titled for a signature, with the three ways to make one", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} />);
    expect(html).toContain("Your signature");
    expect(html).toContain("Draw");
    expect(html).toContain("Type");
    expect(html).toContain("Upload");
  });

  it("keeps Use this signature off until a picture is made", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} />);
    const use = html.split("<button").find((part) => part.includes("Use this signature")) ?? "";
    expect(use).toContain("disabled");
  });

  it("says each box is signed on its own when there is more than one", () => {
    expect(renderToStaticMarkup(<SignatureDialog {...base} count={3} />)).toContain("Each signature box is signed one at a time.");
    expect(renderToStaticMarkup(<SignatureDialog {...base} />)).not.toContain("one at a time");
  });

  it("says that boxes already signed change with the current signature", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} count={3} others={1} />);
    expect(html).toContain("The boxes you already signed change to this one.");
  });

  it("offers Clear this box only on a filled box, and gives the current signature its own padded panel", () => {
    const current = "data:image/png;base64,AAAA";
    expect(renderToStaticMarkup(<SignatureDialog {...base} current={current} />)).not.toContain("Clear this box");
    const html = renderToStaticMarkup(<SignatureDialog {...base} current={current} filled />);
    expect(html).toContain("Clear this box");
    expect(html).toMatch(/<div class="sgn-current"><span class="foot-note">Current signature<\/span>/);
  });

  it("is worded for initials, and says they are kept apart", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} kind="initials" count={2} />);
    expect(html).toContain("Your initials");
    expect(html).toContain("Use these initials");
    expect(html).toContain("Each initials box is filled one at a time.");
    expect(html).toContain("Initials are kept apart from your signature.");
  });

  it("says what the server refused about the picture", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} problem="Draw your signature again." />);
    expect(html).toMatch(/role="alert">Draw your signature again\./);
  });

  it("offers to remove the current picture of its own kind, only when there is one", () => {
    const current = "data:image/png;base64,AAAA";
    expect(renderToStaticMarkup(<SignatureDialog {...base} />)).not.toContain("Remove my");
    expect(renderToStaticMarkup(<SignatureDialog {...base} current={current} />)).toContain("Remove my signature");
    expect(renderToStaticMarkup(<SignatureDialog {...base} kind="initials" current={current} />)).toContain("Remove my initials");
  });

  it("offers the saved signature or initials only when a signed-in staff signer has one that is not in use", () => {
    const saved = "data:image/png;base64,BBBB";
    expect(renderToStaticMarkup(<SignatureDialog {...base} />)).not.toContain("saved signature");
    expect(renderToStaticMarkup(<SignatureDialog {...base} saved={saved} />)).toContain("Use my saved signature");
    expect(renderToStaticMarkup(<SignatureDialog {...base} kind="initials" saved={saved} />)).toContain("Use my saved initials");
    expect(renderToStaticMarkup(<SignatureDialog {...base} current={saved} saved={saved} />)).not.toContain("Use my saved");
  });

  it("marks its button row, so a phone lays the buttons out evenly", () => {
    expect(renderToStaticMarkup(<SignatureDialog open kind="signature" current="" count={1} filled={false} others={0} suggestion="" onUse={vi.fn()} onClear={vi.fn()} onRemove={vi.fn()} onClose={vi.fn()} />)).toContain("acts sgn-acts");
  });
});
