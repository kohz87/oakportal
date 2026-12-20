import { describe, expect, it } from "vitest";
import { orderKeysByForm } from "./order-keys-by-form";

describe("orderKeysByForm", () => {
  it("puts known keys in form order", () => {
    expect(orderKeysByForm(["c", "a"], ["a", "b", "c"])).toEqual(["a", "c"]);
  });
  it("keeps a key the form does not have after the others, in its own order", () => {
    expect(orderKeysByForm(["x", "b", "y", "a"], ["a", "b"])).toEqual(["a", "b", "x", "y"]);
  });
  it("gives the list as it is when the form has no keys", () => {
    expect(orderKeysByForm(["b", "a"], [])).toEqual(["b", "a"]);
  });
});
