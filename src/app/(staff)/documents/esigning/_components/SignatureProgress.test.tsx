import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SignatureProgress } from "./SignatureProgress";

const signing = (total: number, signed: number) => ({
  total,
  signed,
  heading: "Still to sign",
  groups: [],
});

describe("SignatureProgress", () => {
  it("shows 1/2 signed for one of two, and no progress bar (the bar was removed on purpose)", () => {
    const html = renderToStaticMarkup(
      <SignatureProgress signing={signing(2, 1)} title="Lantern pack" />,
    );
    expect(html).toContain("1/2 signed");
    expect(html).not.toContain("bar");
    expect(html).not.toContain("width:");
    expect(html).toContain(
      'aria-label="1 of 2 signed, Lantern pack. Show who is still to sign"',
    );
  });

  it("says no signers yet, with no button, when there are none", () => {
    const html = renderToStaticMarkup(
      <SignatureProgress signing={signing(0, 0)} title="Lantern pack" />,
    );
    expect(html).toContain("No signers yet");
    expect(html).not.toContain("<button");
  });
});
