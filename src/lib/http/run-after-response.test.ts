import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ after: vi.fn() }));
vi.mock("next/server", () => ({ after: h.after }));

import { runAfterResponse } from "./run-after-response";

beforeEach(() => {
  h.after.mockReset();
  h.after.mockImplementation(() => undefined);
});

describe("runAfterResponse", () => {
  it("hands the task to after and does not run it now", async () => {
    const task = vi.fn(async () => undefined);
    await runAfterResponse(task);
    expect(h.after).toHaveBeenCalledWith(task);
    expect(task).not.toHaveBeenCalled();
  });

  it("runs the task now when after throws (outside a request)", async () => {
    h.after.mockImplementation(() => {
      throw new Error("after was called outside a request scope");
    });
    const task = vi.fn(async () => undefined);
    await runAfterResponse(task);
    expect(task).toHaveBeenCalledTimes(1);
  });
});
