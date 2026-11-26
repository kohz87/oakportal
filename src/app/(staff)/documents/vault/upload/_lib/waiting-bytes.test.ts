import { describe, expect, it } from "vitest";
import { toPickedFile } from "./add-picked-file";
import { waitingBytes } from "./waiting-bytes";

describe("waitingBytes", () => {
  it("adds up only the files that are still waiting", () => {
    const waiting = toPickedFile(new File(["abcd"], "Page 1.png"), "k1");
    const done = { ...toPickedFile(new File(["xyz"], "Page 2.png"), "k2"), status: "done" as const };
    expect(waitingBytes([waiting, done])).toBe(4);
  });
});
