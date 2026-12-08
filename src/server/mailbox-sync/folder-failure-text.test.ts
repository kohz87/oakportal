import { describe, expect, it } from "vitest";
import { GraphError } from "@/lib/graph/graph-error";
import { PAGE_LIMIT_CODE } from "@/lib/graph/graph-constants";
import { folderFailureText } from "./folder-failure-text";
import { FAILED_TEXT, FORBIDDEN_TEXT } from "./mailbox-sync-constants";

describe("folderFailureText", () => {
  it("adds Graph's status, except when Microsoft sent none", () => {
    expect(folderFailureText(new GraphError(500))).toBe(FAILED_TEXT + " (Microsoft Graph 500)");
    expect(folderFailureText(new GraphError(403))).toBe(FORBIDDEN_TEXT);
    expect(folderFailureText(new GraphError(502, "too many pages", PAGE_LIMIT_CODE))).toBe(FAILED_TEXT);
    expect(folderFailureText(new Error("connection lost"))).toBe(FAILED_TEXT);
  });
});
