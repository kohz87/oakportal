import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { usePagedRows } from "./use-paged-rows";

const rows = Array.from({ length: 120 }, (_, n) => n);

function Probe({ list }: { list: number[] }) {
  const paged = usePagedRows(list, ["row", "rows"], "k");
  return (
    <div>
      <p data-rows>{paged.rows.join(",")}</p>
      {paged.pager}
    </div>
  );
}

describe("usePagedRows", () => {
  it("hands back the first 50 rows and a pager with the total", () => {
    const html = renderToStaticMarkup(<Probe list={rows} />);
    expect(html).toContain("<p data-rows=\"true\">0,1,");
    expect(html).toContain(",49</p>");
    expect(html).not.toContain(",50<");
    expect(html).toContain("1-50 of 120 rows");
  });
  it("shows no pager while one page holds everything", () => {
    const html = renderToStaticMarkup(<Probe list={rows.slice(0, 50)} />);
    expect(html).not.toContain("Pages");
  });
});
