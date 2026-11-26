import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";

const suffix = randomBytes(4).toString("hex");

afterAll(async () => {
  await db.$disconnect();
});

describe("withAdvisoryLock", () => {
  it("runs fn and returns its value", async () => {
    const result = await withAdvisoryLock("test-run-" + suffix, async () => "done");
    expect(result).toEqual({ ran: true, value: "done" });
  });

  it("returns ran:false for a second concurrent call and releases after the first finishes", async () => {
    const name = "test-concurrent-" + suffix;
    let markStarted: () => void = () => undefined;
    const started = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const first = withAdvisoryLock(name, async () => {
      markStarted();
      await gate;
      return "first";
    });
    await started;

    const second = await withAdvisoryLock(name, async () => "second");
    expect(second).toEqual({ ran: false });

    release();
    expect(await first).toEqual({ ran: true, value: "first" });

    const third = await withAdvisoryLock(name, async () => "third");
    expect(third).toEqual({ ran: true, value: "third" });
  });

  it("releases the lock when fn throws", async () => {
    const name = "test-throw-" + suffix;
    await expect(
      withAdvisoryLock(name, async () => {
        throw new Error("Job failed");
      }),
    ).rejects.toThrow("Job failed");

    const after = await withAdvisoryLock(name, async () => "after");
    expect(after).toEqual({ ran: true, value: "after" });
  });
});
