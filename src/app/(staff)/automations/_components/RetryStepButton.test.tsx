import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RetryStepButton } from "./RetryStepButton";

const form = vi.hoisted(() => ({ state: null as unknown }));
vi.mock("react", async (importOriginal) => ({ ...(await importOriginal<typeof import("react")>()), useActionState: () => [form.state, "", false] }));
vi.mock("../actions/retry-step-action", () => ({ retryStepAction: vi.fn() }));

const render = () => renderToStaticMarkup(<RetryStepButton stepRunId="step" />);

describe("RetryStepButton", () => {
  it("sends no confirmation at first, nor after an ordinary error", () => {
    for (const state of [null, { ok: false, error: "ZZ UX TEST error", fieldErrors: {} }]) {
      form.state = state;
      expect(render()).not.toContain("confirmed");
      expect(render()).not.toContain("Retry anyway");
    }
  });

  it("shows the sentence and Retry anyway, with the confirmation, when the server asks", () => {
    form.state = { ok: false, error: "ZZ UX TEST ask first", fieldErrors: {}, needsConfirm: true };
    expect(render()).toContain("ZZ UX TEST ask first");
    expect(render()).toContain("Retry anyway");
    expect(render()).toContain('name="confirmed" value="yes"');
  });
});
