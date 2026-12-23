import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SharedLine } from "./SharedLine";

const show = (others: string[], companies = 1) => renderToStaticMarkup(<SharedLine label="Date" own={false} others={others} companies={companies} onOwn={() => undefined} />);

describe("SharedLine", () => {
  it("names one or two other documents, and counts them from three on with the names in the title", () => {
    expect(show(["ZZ A"])).toContain(">Also in ZZ A<");
    expect(show(["ZZ A", "ZZ B"])).toContain(">Also in ZZ A and ZZ B<");
    expect(show(["ZZ A", "ZZ B", "ZZ C"])).toContain('title="Also in 3 other documents: ZZ A, ZZ B and ZZ C">Also in 3 other documents<');
    expect(show(["ZZ A", "ZZ B", "ZZ C"], 2)).toContain(">For all 2 companies, also in 3 other documents<");
  });
});
