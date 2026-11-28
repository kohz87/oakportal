import { describe, expect, it } from "vitest";
import { parseBadKeys } from "./parse-bad-keys";

describe("parseBadKeys", () => {
  it("keeps only real question keys, once each", () => {
    expect(parseBadKeys("email,nric,email,<script>", ["email", "nric", "name"])).toEqual(["email", "nric"]);
    expect(parseBadKeys(undefined, ["email"])).toEqual([]);
    expect(parseBadKeys("", ["email"])).toEqual([]);
  });
});
