import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { completionText } from "../_lib/completion-text";
import { FormListCard } from "./FormListCard";

const base = { id: "f1", title: "Intake", status: "PUBLISHED", fieldCount: 3, submissionsCount: 5, completion: null, updatedAt: new Date("2026-12-01"), createdAt: new Date("2026-11-03T04:00:00Z"), description: null, tags: [] } as unknown as Parameters<typeof FormListCard>[0];

describe("FormListCard new-response pill", () => {
  it("uses the same words as the Forms tab badge, in its tooltip and for screen readers", () => {
    const html = renderToStaticMarkup(<FormListCard {...base} newResponses={2} />);
    expect(html).toContain("2 new");
    expect(html).toContain('title="2 new form responses waiting for review"');
    expect(html).toContain('<span class="sr-only"> form responses waiting for review</span>');
  });
  it("uses the singular for one", () => {
    expect(renderToStaticMarkup(<FormListCard {...base} newResponses={1} />)).toContain('title="1 new form response waiting for review"');
  });
});

describe("FormListCard description and created date", () => {
  it("shows both, so two forms with like names can be told apart", () => {
    const html = renderToStaticMarkup(<FormListCard {...base} description="For dormant companies" />);
    expect(html).toContain("For dormant companies");
    expect(html).toContain("Created 3 Nov 2026");
  });
});

describe("FormListCard completion pill", () => {
  it("shows no completion pill when there are no responses, only the 0 responses count", () => {
    const html = renderToStaticMarkup(<FormListCard {...base} submissionsCount={0} />);
    expect(html).toContain("0 responses");
    expect(html).not.toContain("No responses yet");
  });
  it("shows completion once there are responses", () => {
    const html = renderToStaticMarkup(<FormListCard {...base} submissionsCount={5} completion={80} />);
    expect(html).toContain(completionText(5, 80));
  });
});
