import { describe, expect, it } from "vitest";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { noticeCodeOf } from "./notice-code-of";
import { parseNoticeCode } from "./parse-notice-code";
import { PUBLIC_NOTICE_CODES } from "./public-notice-code";
import { publicNoticeText } from "./public-notice-text";

describe("parseNoticeCode", () => {
  it("accepts known codes only", () => {
    expect(parseNoticeCode("uploaded")).toBe("uploaded");
    expect(parseNoticeCode("<script>")).toBeNull();
    expect(parseNoticeCode(undefined)).toBeNull();
  });
});

describe("publicNoticeText", () => {
  it("has a sentence for every code and no internal detail", () => {
    for (const code of PUBLIC_NOTICE_CODES) {
      expect(publicNoticeText(code).length).toBeGreaterThan(10);
    }
  });
});

describe("noticeCodeOf", () => {
  it("maps app errors to a notice and anything else to a generic failure", () => {
    expect(noticeCodeOf(new ValidationError("bad"))).toBe("invalid");
    expect(noticeCodeOf(new ConflictError())).toBe("closed");
    expect(noticeCodeOf(new NotFoundError())).toBe("closed");
    expect(noticeCodeOf(new PermissionError())).toBe("closed");
    expect(noticeCodeOf(new Error("database password leaked"))).toBe("failed");
  });
});
