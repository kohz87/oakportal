import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import { StagedCcList } from "./StagedCcList";

const people = [
  { name: "ZZ UX TEST One", email: "one@example.com" },
  { name: "ZZ UX TEST Two", email: "two@example.com" },
];

describe("StagedCcList", () => {
  it("renders nothing when no one is staged", () => {
    expect(renderToStaticMarkup(<StagedCcList people={[]} onRemove={vi.fn()} />)).toBe("");
  });

  it("lists each staged person with a count, name and email", () => {
    const html = renderToStaticMarkup(<StagedCcList people={people} onRemove={vi.fn()} />);
    expect(html).toContain("To add (2)");
    expect(html).toContain("ZZ UX TEST One");
    expect(html).toContain("one@example.com");
    expect(html).toContain("ZZ UX TEST Two");
    expect(html).toContain("two@example.com");
  });

  it("labels each remove button with its email and passes that email when pressed", () => {
    const onRemove = vi.fn();
    const tree = StagedCcList({ people, onRemove });
    const remove = findElements(tree, (el) => el.props["aria-label"] === "Remove two@example.com from the list");
    expect(remove).toHaveLength(1);
    (remove[0].props.onClick as () => void)();
    expect(onRemove).toHaveBeenCalledWith("two@example.com");
  });
});
