import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { FinishLaterDialog } from "./FinishLaterDialog";

// The dialog's state is set by the test, and its effect (which runs the save) is run by hand.
const state = vi.hoisted(() => ({ result: "pending" as string, effects: [] as (() => unknown)[], set: [] as unknown[] }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: unknown) => [typeof initial === "string" ? state.result : initial, (value: unknown) => void state.set.push(value)],
  useRef: (initial: unknown) => ({ current: initial }),
  useEffect: (effect: () => unknown) => void state.effects.push(effect),
}));

function html(result: "pending" | "saved" | "failed" | "reload", extra: { expiresLabel?: string | null; requiresCode?: boolean } = {}): string {
  state.result = result;
  return renderToStaticMarkup(
    <FinishLaterDialog save={() => Promise.resolve("saved")} onReload={vi.fn()} expiresLabel={extra.expiresLabel ?? null} requiresCode={extra.requiresCode ?? false} onClose={vi.fn()} />,
  );
}

describe("FinishLaterDialog", () => {
  it("never says the progress is saved while the save is pending or has failed", () => {
    expect(html("pending")).toContain("Saving your progress…");
    expect(html("pending")).not.toContain("Your progress is saved");
    expect(html("failed")).not.toContain("Your progress is saved");
    expect(html("failed")).toContain("Your progress is not saved");
  });

  it.each([
    ["answers no", () => Promise.resolve("failed" as const), "failed"],
    ["throws", () => Promise.reject(new Error("offline")), "failed"],
    ["answers yes", () => Promise.resolve("saved" as const), "saved"],
    ["needs a reload", () => Promise.resolve("reload" as const), "reload"],
  ])("runs the save on opening, and says what it answered when it %s", async (_label, save, result) => {
    state.effects.length = 0;
    renderToStaticMarkup(<FinishLaterDialog save={save} onReload={vi.fn()} expiresLabel={null} requiresCode={false} onClose={vi.fn()} />);
    FinishLaterDialog({ save, onReload: vi.fn(), expiresLabel: null, requiresCode: false, onClose: vi.fn() });
    state.set.length = 0;
    state.effects[0]!();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(state.set).toEqual(["pending", result]);
  });

  it("is labelled Finish later", () => {
    expect(html("saved")).toContain('aria-label="Finish later"');
  });

  it("gives the date and the code note only when they apply", () => {
    expect(html("saved", { expiresLabel: "25 Dec 2026, 11:24" })).toContain("You can sign until 25 Dec 2026, 11:24.");
    expect(html("saved")).not.toContain("You can sign until");
    expect(html("saved", { requiresCode: true })).toContain("You will be asked for a new code.");
    expect(html("saved")).not.toContain("new code");
  });

  // A region that is replaced along with its text is not announced, so one stays through every state.
  it.each(["pending", "saved", "failed", "reload"] as const)("has one polite status region holding the answer when %s", (result) => {
    const page = html(result);
    expect(page.match(/role="status"/g)).toHaveLength(1);
    expect(page).toMatch(/<div role="status" aria-live="polite"><h2>[^<]+<\/h2><p>/);
  });

  it("offers Reload, and says nothing about the connection, when the page cannot save", () => {
    const page = html("reload");
    expect(page).toContain("Reload");
    expect(page).not.toContain("connection");
    expect(page).not.toContain("Try again");
  });
});
