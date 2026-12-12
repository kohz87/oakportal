import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SignatureDialog } from "./SignatureDialog";

describe("SignatureDialog", () => {
  const base = {
    open: true,
    kind: "signature" as const,
    current: "",
    count: 1,
    suggestion: "MLT",
    onUse: vi.fn(),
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

  it("says where the picture goes when there is more than one box", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} count={3} />);
    expect(html).toContain("This goes in all 3 signature boxes.");
  });

  it("offers Remove signature only when one is already there", () => {
    expect(renderToStaticMarkup(<SignatureDialog {...base} />)).not.toContain("Remove signature");
    const html = renderToStaticMarkup(<SignatureDialog {...base} current="data:image/png;base64,AAAA" />);
    expect(html).toContain("Remove signature");
    expect(html).toContain("Current signature");
  });

  it("is worded for initials, and says they are kept apart", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} kind="initials" count={2} />);
    expect(html).toContain("Your initials");
    expect(html).toContain("Use these initials");
    expect(html).toContain("This goes in all 2 initials boxes.");
    expect(html).toContain("Initials are kept apart from your signature.");
  });

  it("says what the server refused about the picture", () => {
    const html = renderToStaticMarkup(<SignatureDialog {...base} problem="Draw your signature again." />);
    expect(html).toMatch(/role="alert">Draw your signature again\./);
  });
});
