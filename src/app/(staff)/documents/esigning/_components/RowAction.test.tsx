import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EnvelopeRowActionKind } from "../_lib/envelope-row-action";
import type { EnvelopeListRow } from "./envelope-list-row";
import { RowAction } from "./RowAction";

vi.mock("./RemindButton", async () => {
  const { createElement } = await import("react");
  return {
    RemindButton: (props: { envelopeId: string; title: string }) =>
      createElement("remind-probe", {
        "data-id": props.envelopeId,
        "data-title": props.title,
      }),
  };
});

// Only the fields the button reads; the rest of the row is not needed here.
const render = (action: EnvelopeRowActionKind, status = "SENT", opensWizard = false) => {
  const row = {
    id: "e1",
    title: "Lantern pack",
    status,
    action,
    opensWizard,
  } as unknown as EnvelopeListRow;
  return renderToStaticMarkup(
    <RowAction row={row} listHref="/documents/esigning" />,
  );
};

describe("RowAction", () => {
  it("gives Continue for a draft, linking to the wizard", () => {
    const html = render("continue", "DRAFT", true);
    expect(html).toContain(">Continue<");
    expect(html).toContain('href="/documents/esigning/new?envelope=e1"');
  });

  it("gives View for an envelope, linking to its page", () => {
    const html = render("view", "COMPLETED");
    expect(html).toContain(">View<");
    expect(html).toContain(
      'href="/documents/esigning/e1?back=%2Fdocuments%2Fesigning"',
    );
  });

  it("a draft given View, to someone who only reads, opens the envelope page", () => {
    expect(render("view", "DRAFT")).toContain(
      'href="/documents/esigning/e1?back=%2Fdocuments%2Fesigning"',
    );
  });

  it("gives Remind through the reminder button, with the envelope id and title", () => {
    const html = render("remind");
    expect(html).toContain('data-id="e1"');
    expect(html).toContain('data-title="Lantern pack"');
  });
});

describe("RowAction look", () => {
  it("draws View and Continue with the shared action class, so they are one width and one radius", () => {
    expect(render("view")).toContain("esg-act");
    expect(render("continue", "DRAFT")).toContain("esg-act");
  });
});
