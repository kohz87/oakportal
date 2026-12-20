import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { RepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { AnswerItemList } from "./AnswerItemList";

const data = { section: {} as RepeatEntries["section"], title: "Directors", entries: [{ number: 1, title: "Director 1", rows: [{ key: "n", label: "Name", value: "Ann" }] }] } as RepeatEntries;

describe("AnswerItemList", () => {
  it("lists plain questions together and puts a section's cards where the section sits", () => {
    const html = renderToStaticMarkup(
      <AnswerItemList items={[{ kind: "pair", label: "Company", value: "Kopi Lane" }, { kind: "repeat", data }, { kind: "pair", label: "Notes", value: "ok" }]} />,
    );
    expect(html.indexOf("Company")).toBeLessThan(html.indexOf("Director 1"));
    expect(html.indexOf("Director 1")).toBeLessThan(html.indexOf("Notes"));
    expect(html.split('<dl class="kv">').length - 1).toBe(3);
  });
});
