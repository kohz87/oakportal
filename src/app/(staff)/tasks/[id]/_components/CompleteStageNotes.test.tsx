import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CompleteStageNotes } from "./CompleteStageNotes";

describe("CompleteStageNotes", () => {
  it("lists the checklist items that are not ticked", () => {
    const html = renderToStaticMarkup(<CompleteStageNotes unticked={["Check the address", "Send the welcome note"]} isLast={false} />);
    expect(html).toContain("These checklist items are not ticked yet:");
    expect(html).toContain("<li>Check the address</li>");
    expect(html).toContain("<li>Send the welcome note</li>");
    expect(html).not.toContain("This completes the task");
  });

  it("uses the singular for one item", () => {
    expect(renderToStaticMarkup(<CompleteStageNotes unticked={["Check the address"]} isLast={false} />)).toContain("This checklist item is not ticked yet:");
  });

  it("says that finishing the last stage completes the task", () => {
    const html = renderToStaticMarkup(<CompleteStageNotes unticked={[]} isLast />);
    expect(html).toContain("This completes the task.");
    expect(html).not.toContain("not ticked");
  });
});
