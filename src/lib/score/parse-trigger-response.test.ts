import { describe, expect, it } from "vitest";
import { parseTriggerResponse } from "./parse-trigger-response";

describe("parseTriggerResponse", () => {
  it("reads a started job", () => {
    expect(parseTriggerResponse(200, '{"ok":true,"jobId":"job_1"}')).toEqual({ kind: "started", jobId: "job_1" });
  });

  it("reads a skipped repeat as started with no job id", () => {
    expect(parseTriggerResponse(200, '{"ok":true,"jobId":null}')).toEqual({ kind: "started", jobId: null });
  });

  it("reads a queued call", () => {
    expect(parseTriggerResponse(202, '{"ok":true,"queued":true,"queueId":"q_9"}')).toEqual({
      kind: "queued",
      queueId: "q_9",
    });
  });

  it("maps each documented error status to a message and retry flag", () => {
    const cases: Array<[number, string, boolean]> = [
      [401, "unauthorized", false],
      [404, "not_found", false],
      [410, "deleted", false],
      [413, "too_large", false],
      [415, "not_json", false],
      [429, "rate_limited", true],
      [503, "not_ready", true],
    ];
    for (const [status, code, retryable] of cases) {
      const outcome = parseTriggerResponse(status, "");
      expect(outcome).toMatchObject({ kind: "failed", status, code, retryable });
      if (outcome.kind === "failed") expect(outcome.message.length).toBeGreaterThan(10);
    }
  });

  it("uses Score's error code for a busy trigger", () => {
    const outcome = parseTriggerResponse(429, '{"error":{"code":"trigger_busy","message":"busy"}}');
    expect(outcome).toMatchObject({ kind: "failed", code: "trigger_busy", retryable: true });
  });

  it("treats a 200 that is not the documented shape as unexpected", () => {
    expect(parseTriggerResponse(200, "<html>")).toMatchObject({ kind: "failed", code: "unexpected", retryable: false });
  });
});
