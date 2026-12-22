import type { FakeRow } from "./fake-row";

export function fakeForm(rows: FakeRow[]) {
  return { querySelectorAll: (selector: string) => (selector === "[data-pub-row]" ? rows : rows.filter((row) => row.attrs["data-pub-marked"] === "1")) };
}
