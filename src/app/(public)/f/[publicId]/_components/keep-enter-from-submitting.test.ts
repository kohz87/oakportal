import type { KeyboardEvent } from "react";
import { describe, expect, it, vi } from "vitest";
import { keepEnterFromSubmitting } from "./keep-enter-from-submitting";

const press = (key: string) => {
  const preventDefault = vi.fn();
  keepEnterFromSubmitting({ key, preventDefault } as unknown as KeyboardEvent<HTMLInputElement>);
  return preventDefault;
};

describe("keepEnterFromSubmitting", () => {
  it("stops Enter, so the answers form is not sent from the FAQ search box", () => {
    expect(press("Enter")).toHaveBeenCalledTimes(1);
  });
  it("leaves other keys alone", () => {
    expect(press("a")).not.toHaveBeenCalled();
    expect(press("Escape")).not.toHaveBeenCalled();
  });
});
