import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DeadlineCheckChip } from "./DeadlineCheckChip";

describe("DeadlineCheckChip", () => {
  it("turns Date to check on without keeping the Pending filing filter, which it cannot combine with", () => {
    const html = renderToStaticMarkup(<DeadlineCheckChip search={{ view: "table", page: 1, pending: true }} />);
    expect(html).toContain('href="/deadlines?view=table&amp;check=1"');
    expect(html).not.toContain("pending");
  });
});
