import { describe, expect, it } from "vitest";
import { ScoreCallError } from "./score-call-error";
import { withScoreDeadline } from "./with-score-deadline";

describe("withScoreDeadline", () => {
  it("gives the result of a call that answers in time", async () => {
    await expect(withScoreDeadline(Promise.resolve("ok"), 1_000)).resolves.toBe("ok");
  });

  it("fails with a plain timeout when the call never answers", async () => {
    const never = new Promise<string>(() => undefined);
    const failure = withScoreDeadline(never, 20);
    await expect(failure).rejects.toBeInstanceOf(ScoreCallError);
    await expect(failure).rejects.toMatchObject({ failureCode: "timeout", message: "Score did not answer in time." });
  });

  it("passes on the error of a call that fails first", async () => {
    await expect(withScoreDeadline(Promise.reject(new Error("refused")), 1_000)).rejects.toThrow("refused");
  });
});
