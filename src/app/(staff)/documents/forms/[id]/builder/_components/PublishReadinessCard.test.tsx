import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PublishReadinessCard } from "./PublishReadinessCard";

const text = (html: string) => html.replaceAll("<!-- -->", "");
const none = { blockers: [], warnings: [] };

describe("PublishReadinessCard", () => {
  it("lists blockers, then warnings, each with a link to its question", () => {
    const html = text(
      renderToStaticMarkup(
        <PublishReadinessCard
          status="DRAFT"
          readiness={{
            blockers: [{ message: "Rule points at a missing question.", fieldId: "f1" }],
            warnings: [{ message: "Upload has no size limit.", fieldId: "f2" }, { message: "No summary columns." }],
          }}
        />,
      ),
    );
    expect(html.indexOf("Rule points at a missing question.")).toBeLessThan(html.indexOf("Upload has no size limit."));
    expect(html.indexOf("Upload has no size limit.")).toBeLessThan(html.indexOf("No summary columns."));
    expect(html).toContain('href="#field-f1">Go to question</a>');
    expect(html).toContain('href="#field-f2">Go to question</a>');
    expect(html.match(/Go to question/g)).toHaveLength(2);
  });

  it("says nothing to fix when there is nothing listed", () => {
    expect(renderToStaticMarkup(<PublishReadinessCard status="DRAFT" readiness={none} />)).toContain("Nothing to fix.");
  });

  it("shows the status pill for each case", () => {
    const blocked = renderToStaticMarkup(<PublishReadinessCard status="DRAFT" readiness={{ blockers: [{ message: "x" }], warnings: [] }} />);
    expect(blocked).toContain("Needs attention");
    expect(blocked).toContain("t-amber");
    expect(renderToStaticMarkup(<PublishReadinessCard status="DRAFT" readiness={none} />)).toContain(">Ready<");
    expect(renderToStaticMarkup(<PublishReadinessCard status="PUBLISHED" readiness={none} />)).toMatch(/t-green[^>]*>(<[^>]*>)*Published</);
  });

  it("gives the card its title and the publishing help", () => {
    const html = renderToStaticMarkup(<PublishReadinessCard status="DRAFT" readiness={none} />);
    expect(html).toContain("Ready to publish?");
    expect(html).toContain("Blockers stop publishing. Warnings are worth a look.");
  });

  it("shows no codes as words on the screen", () => {
    const html = renderToStaticMarkup(<PublishReadinessCard status="PUBLISHED" readiness={{ blockers: [], warnings: [{ message: "Check the setup.", fieldId: "f9" }] }} />);
    expect(html).not.toMatch(/\b[A-Z]{3,}_[A-Z_]+\b/);
  });
});
