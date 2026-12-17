import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AutoSignPanel, type AutoSignView } from "./AutoSignPanel";

const page = vi.hoisted(() => ({ live: false }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useSyncExternalStore: (_subscribe: unknown, client: () => unknown, server: () => unknown) => (page.live ? client() : server()),
}));

// Made-up pictures and wording only.
const PICTURE = "data:image/png;base64,ZZUXTEST";
const base: AutoSignView = {
  documents: ["ZZ UX TEST Share transfer.pdf"],
  signatureCount: 3,
  initialsCount: 1,
  dateCount: 0,
  requiredLeft: 0,
  optionalLeft: 0,
  consentText: "I agree to sign electronically.",
  signature: PICTURE,
  initials: PICTURE,
};

describe("AutoSignPanel", () => {
  it("names the boxes and counts the button, for several boxes", () => {
    page.live = true;
    const markup = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} />);
    expect(markup).toContain("We will sign 3 signature boxes and 1 initials box.");
    expect(markup).toContain("Sign all 4 boxes");
  });

  it("uses the singular for one box", () => {
    page.live = true;
    const markup = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} signatureCount={1} initialsCount={0} />);
    expect(markup).toContain("Sign 1 box");
  });

  it("shows the consent wording and the agreement line", () => {
    page.live = true;
    const markup = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} />);
    expect(markup).toContain("I agree to sign electronically.");
    expect(markup).toContain("By pressing the button you agree to this.");
  });

  it("shows the saved signature picture, and the initials picture only when there are initials", () => {
    page.live = true;
    const both = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} />);
    expect(both.match(/<img[^>]*>/g)?.length).toBe(2);
    const signatureOnly = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} initials={null} />);
    expect(signatureOnly.match(/<img[^>]*>/g)?.length).toBe(1);
  });

  it("says how many required boxes are left for the page", () => {
    page.live = true;
    const markup = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} requiredLeft={2} />);
    expect(markup).toContain("Then you fill in 2 more boxes on the page.");
  });

  it("offers the optional sentence only when nothing is required", () => {
    page.live = true;
    const optional = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} optionalLeft={1} />);
    expect(optional).toContain("Optional boxes are left empty.");
    const both = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} requiredLeft={1} optionalLeft={1} />);
    expect(both).not.toContain("Optional boxes are left empty.");
  });

  it("says the date boxes get today's date", () => {
    page.live = true;
    const withDates = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} dateCount={1} />);
    expect(withDates).toContain("Date signed boxes are filled with today");
    const without = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} dateCount={0} />);
    expect(without).not.toContain("Date signed boxes");
  });

  it("posts to the auto-sign address of this link", () => {
    page.live = true;
    const markup = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} />);
    expect(markup).toContain('action="/s/made-up-token/auto-sign"');
  });

  it("keeps the button disabled until the page is live", () => {
    page.live = false;
    const before = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} />);
    expect(before.match(/<button[^>]*>/)?.[0]).toContain("disabled");
    page.live = true;
    const after = renderToStaticMarkup(<AutoSignPanel token="made-up-token" {...base} />);
    expect(after.match(/<button[^>]*>/)?.[0]).not.toContain("disabled");
  });
});
