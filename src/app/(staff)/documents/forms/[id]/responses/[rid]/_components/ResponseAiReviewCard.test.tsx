import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { AiReview } from "@/server/forms/read-ai-review";
import { ResponseAiReviewCard } from "./ResponseAiReviewCard";

const REVIEW: AiReview = {
  status: "completed",
  reviewRequired: true,
  severity: "high",
  summary: "No bank statement is attached.",
  tags: ["missing-file"],
  sections: [
    { title: "Issues found", type: "bullet_list", content: null, items: ["No statement"], entries: [] },
    { title: "Notes", type: "text", content: "Check the date.", items: [], entries: [] },
    { title: "Figures", type: "key_value", content: null, items: [], entries: [{ label: "Total", value: "1,200" }] },
  ],
  model: null,
  runKey: null,
  warningSignature: "sig",
  resolvedWarningSignature: null,
  resolvedAt: null,
  resolvedReason: null,
  processedAt: null,
  attachmentCount: 2,
  unsupportedAttachmentNames: ["a.heic"],
  omittedAttachmentNames: [],
  error: null,
};

const SHOWN = { review: REVIEW, flagged: true, resolvedDateText: null, processedDateText: "1 Dec 2026" };

describe("ResponseAiReviewCard", () => {
  it("renders nothing when there is no review and nothing is flagged", () => {
    expect(renderToStaticMarkup(<ResponseAiReviewCard review={null} flagged={false} resolvedDateText={null} processedDateText={null} />)).toBe("");
  });

  it("says needs a look, the severity, the summary and the tags in plain words", () => {
    const html = renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} />);
    expect(html).toContain("AI review");
    expect(html).toContain("Needs a look");
    expect(html).toContain("Severity: High");
    expect(html).toContain("No bank statement is attached.");
    expect(html).toContain("missing-file");
  });

  it("renders all three section types", () => {
    const html = renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} />);
    expect(html).toContain("<li");
    expect(html).toContain("Check the date.");
    expect(html).toContain("1,200");
  });

  it("lists the files it could not read", () => {
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} />)).toContain("a.heic");
  });

  it("says the old system flagged a response that kept no details", () => {
    const html = renderToStaticMarkup(<ResponseAiReviewCard review={null} flagged={true} resolvedDateText={null} processedDateText={null} />);
    expect(html).toContain("The old system flagged this response but kept no details.");
  });

  it("says it was made in the old system only when it was", () => {
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} />)).toContain("made in the old system");
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} review={{ ...REVIEW, runKey: "ZZ_run" }} />)).not.toContain("old system");
  });

  it("says a failed automation review did not finish, without naming the old system", () => {
    const html = renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} flagged={false} review={{ ...REVIEW, status: "failed", runKey: "ZZ_run" }} />);
    expect(html).toContain("Did not finish");
    expect(html).not.toContain("old system");
  });

  it("shows the resolved line only for the finding that was resolved", () => {
    const resolved = { ...REVIEW, runKey: "ZZ_run", resolvedReason: "ZZ checked", resolvedWarningSignature: "old-sig" };
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} resolvedDateText="2 Dec 2026" review={resolved} />)).not.toContain("Resolved");
    const same = { ...resolved, resolvedWarningSignature: "sig" };
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} flagged={false} resolvedDateText="2 Dec 2026" review={same} />)).toContain("Resolved 2 Dec 2026");
  });

  it("does not show an old resolution under a later clean review", () => {
    const clean = { ...REVIEW, runKey: "ZZ_run", reviewRequired: false, warningSignature: null, resolvedWarningSignature: "old-sig", resolvedReason: "ZZ checked" };
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} flagged={false} resolvedDateText="2 Dec 2026" review={clean} />)).not.toContain("Resolved");
  });

  it("keeps the resolved line of a review that was resolved without a signature", () => {
    const review = { ...REVIEW, warningSignature: null, resolvedReason: "ZZ checked" };
    expect(renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} flagged={false} resolvedDateText="2 Dec 2026" review={review} />)).toContain("Resolved 2 Dec 2026");
  });

  it("renders hostile text as text", () => {
    const hostile: AiReview = { ...REVIEW, summary: '<img src=x onerror="alert(1)">' };
    const html = renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} review={hostile} />);
    expect(html).toContain("&lt;img src=x onerror=");
    expect(html).not.toContain("<img src=x");
  });

  it("never shows the stored code words", () => {
    const html = renderToStaticMarkup(<ResponseAiReviewCard {...SHOWN} />);
    expect(html).not.toContain("reviewRequired");
    expect(html).not.toContain("bullet_list");
    expect(html).not.toContain("key_value");
  });
});
