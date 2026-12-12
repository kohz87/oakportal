import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { ManualCopyField } from "./ManualCopyField";

const input = vi.hoisted(() => ({ focus: vi.fn(), select: vi.fn(), setSelectionRange: vi.fn() }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useRef: () => ({ current: input }),
  useEffect: (effect: () => void) => effect(),
}));

const TEXT = "https://sign.example.test/fake-link";

describe("the copy-by-hand box", () => {
  it("selects the whole text by range as well, which iOS needs, when shown and when focused", () => {
    const field = ManualCopyField({ text: TEXT, label: "Signing link" }) as ReactElement<{ onFocus: (e: unknown) => void }>;
    expect(input.setSelectionRange).toHaveBeenLastCalledWith(0, TEXT.length);
    input.setSelectionRange.mockClear();
    field.props.onFocus({ currentTarget: input });
    expect(input.setSelectionRange).toHaveBeenCalledWith(0, TEXT.length);
  });
});
