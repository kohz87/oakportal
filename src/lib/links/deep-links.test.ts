import { describe, expect, it } from "vitest";
import { envelopeHref } from "./envelope-href";
import { generatedBatchHref } from "./generated-batch-href";
import { generatedDocumentHref } from "./generated-document-href";
import { openDeadlineHref } from "./open-deadline-href";
import { overdueDeadlineHref } from "./overdue-deadline-href";
import { overdueDeadlinesHref } from "./overdue-deadlines-href";

describe("deep links", () => {
  it("opens the exact deadline, not the general matrix", () => {
    expect(openDeadlineHref("d1")).toBe("/deadlines?deadline=d1");
  });

  it("opens the overdue filter from the bell", () => {
    expect(overdueDeadlinesHref()).toBe("/deadlines?overdue=1");
  });

  it("opens a late deadline over the overdue list", () => {
    expect(overdueDeadlineHref("a b&c")).toBe("/deadlines?view=table&overdue=1&deadline=a%20b%26c");
  });

  it("opens one batch's documents", () => {
    expect(generatedBatchHref("b1")).toBe("/documents/generated?batch=b1");
  });

  it("opens the agreement's letter and envelope themselves", () => {
    expect(generatedDocumentHref("g1")).toBe("/documents/generated/g1");
    expect(envelopeHref("e1")).toBe("/documents/esigning/e1");
  });

  it("encodes an id that is not plain", () => {
    expect(openDeadlineHref("a b&c")).toBe("/deadlines?deadline=a%20b%26c");
    expect(envelopeHref("a/b")).toBe("/documents/esigning/a%2Fb");
  });
});
