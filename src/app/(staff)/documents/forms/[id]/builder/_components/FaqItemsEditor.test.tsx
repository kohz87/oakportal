import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FaqItemsEditor } from "./FaqItemsEditor";

const items = [
  { id: "a", header: "ZZ first question", bodyHtml: "<p>ZZ answer one</p>" },
  { id: "b", header: "ZZ second question", bodyHtml: "<p>ZZ answer two</p>" },
];

describe("FaqItemsEditor", () => {
  it("renders one card per item", () => {
    const html = renderToStaticMarkup(<FaqItemsEditor items={items} onItems={() => {}} />);
    expect(html.match(/class="card/g)?.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain("ZZ first question");
    expect(html).toContain("ZZ second question");
  });

  it("disables Remove when only one item is left", () => {
    const html = renderToStaticMarkup(
      <FaqItemsEditor items={[items[0]]} onItems={() => {}} />,
    );
    const remove = html.match(/<button[^>]*>Remove<\/button>/)?.[0] ?? "";
    expect(remove).toContain("disabled");
  });

  it("disables Move up on the first item and Move down on the last", () => {
    const html = renderToStaticMarkup(<FaqItemsEditor items={items} onItems={() => {}} />);
    const moveUp = html.match(/<button[^>]*>Move up<\/button>/g) ?? [];
    const moveDown = html.match(/<button[^>]*>Move down<\/button>/g) ?? [];
    expect(moveUp[0]).toContain("disabled");
    expect(moveUp[1]).not.toContain("disabled");
    expect(moveDown[0]).not.toContain("disabled");
    expect(moveDown[1]).toContain("disabled");
  });

  it("offers Add item", () => {
    const html = renderToStaticMarkup(<FaqItemsEditor items={items} onItems={() => {}} />);
    expect(html).toContain("Add item");
  });
});
