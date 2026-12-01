import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

let query = "";
vi.mock("next/navigation", () => ({
  usePathname: () => "/setup/users",
  useSearchParams: () => new URLSearchParams(query),
}));

import { useTableSort } from "./use-table-sort";

const people = [{ name: "Zoe" }, { name: "abel" }, { name: "Ann" }];

function Probe() {
  const { rows, sort } = useTableSort(people, ["name"]);
  return <p data-href={sort.baseHref}>{rows.map((row) => row.name).join(",")}</p>;
}

describe("useTableSort", () => {
  it("keeps the order it was given without a sort", () => {
    query = "";
    expect(renderToStaticMarkup(<Probe />)).toContain(">Zoe,abel,Ann<");
  });
  it("sorts by ?sort= without regard to capitals and keeps the other parameters in the base link", () => {
    query = "q=x&sort=name&dir=desc";
    const html = renderToStaticMarkup(<Probe />);
    expect(html).toContain(">Zoe,Ann,abel<");
    expect(html).toContain('data-href="/setup/users?q=x&amp;sort=name&amp;dir=desc"');
  });
  it("ignores a sort key that is not allowed", () => {
    query = "sort=password";
    expect(renderToStaticMarkup(<Probe />)).toContain(">Zoe,abel,Ann<");
  });
});
