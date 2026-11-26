import { describe, expect, it } from "vitest";
import type { DataColumn } from "./data-table-types";
import { pickVisibleColumns } from "./pick-visible-columns";

type Row = { name: string; uen: string; owner: string };
const columns: DataColumn<Row>[] = [
  { key: "name", label: "Company" },
  { key: "uen", label: "UEN" },
  { key: "owner", label: "Owner" },
];

describe("pickVisibleColumns", () => {
  it("returns every column when no keys are given", () => {
    expect(pickVisibleColumns(columns)).toHaveLength(3);
  });

  it("keeps column order and drops the others", () => {
    expect(pickVisibleColumns(columns, ["owner", "name"]).map((c) => c.key)).toEqual(["name", "owner"]);
  });
});
