// An imported FAQ block: questions and answers render, scripts and handlers are removed, and only the first item opens when asked.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { FaqBlock } from "@/server/forms/public/read-faq-block";
import { PublicFormFaqBlock } from "./PublicFormFaqBlock";

const faq = (open: FaqBlock["open"], bodyHtml = "<p>Within six months.</p>"): FaqBlock => ({
  title: "Commonly asked questions",
  open,
  items: [
    { header: "When is the meeting?", bodyHtml },
    { header: "Where is it held?", bodyHtml: "<p>Online.</p>" },
  ],
});

describe("PublicFormFaqBlock", () => {
  it("shows the question and its answer", () => {
    const out = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("none")} />);
    expect(out).toContain("When is the meeting?");
    expect(out).toContain("Within six months.");
  });

  it("removes a script and an event handler from the answer", () => {
    const out = renderToStaticMarkup(
      <PublicFormFaqBlock faq={faq("none", '<p onclick="steal()">Safe</p><script>alert(1)</script>')} />,
    );
    expect(out).toContain("Safe");
    expect(out).not.toContain("<script");
    expect(out).not.toContain("onclick");
  });

  it("opens only the first item for first", () => {
    const out = renderToStaticMarkup(<PublicFormFaqBlock faq={faq("first")} />);
    expect(out.match(/open=""/g)).toHaveLength(1);
  });
});
