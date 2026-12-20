import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { repeatTotalValues } from "./repeat-total-values";
import { PublicFormRepeatTotal } from "./PublicFormRepeatTotal";

const props = { startKey: "dirs", fieldKey: "shares", label: "Total shares", suffix: " shares", target: 100, initial: "60" };

describe("PublicFormRepeatTotal", () => {
  it("shows the server's total and the target line", () => {
    const html = renderToStaticMarkup(<PublicFormRepeatTotal {...props} />);
    expect(html).toContain("Total shares: 60 shares");
    expect(html).toContain("is-off");
    expect(html).toContain("This should add up to 100 shares.");
  });

  it("does not mark a total that matches", () => {
    const html = renderToStaticMarkup(<PublicFormRepeatTotal {...props} initial="100" />);
    expect(html).not.toContain("is-off");
  });

  it("does not count a disabled entry control", () => {
    const values = repeatTotalValues(
      [
        { name: "answer:shares#0", value: "40", disabled: false },
        { name: "answer:shares#1", value: "30", disabled: true },
        { name: "answer:shares#2", value: "20", disabled: false },
      ],
      "shares",
    );
    expect(values).toEqual(["40", null, "20"]);
  });
});
