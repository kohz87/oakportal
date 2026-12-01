import { describe, expect, it } from "vitest";
import { noticeToken } from "./notice-token";
import { noticesNotHidden } from "./notices-not-hidden";

const mail = { id: "mail-outbox", text: "Email is off" };
const jobs = { id: "jobs-failed", text: "2 jobs failed" };
const notices = [mail, jobs];

describe("noticesNotHidden", () => {
  it("shows every notice when none was hidden", () => {
    expect(noticesNotHidden(notices, "")).toEqual(notices);
  });
  it("leaves out the hidden ones and keeps the rest", () => {
    expect(noticesNotHidden(notices, noticeToken(mail))).toEqual([jobs]);
    expect(noticesNotHidden(notices, noticeToken(mail) + "\n" + noticeToken(jobs))).toEqual([]);
  });
  it("shows a hidden notice again when its text changed (a new failure)", () => {
    const hidden = noticeToken(jobs);
    expect(noticesNotHidden([{ id: "jobs-failed", text: "3 jobs failed" }], hidden)).toHaveLength(1);
  });
});
