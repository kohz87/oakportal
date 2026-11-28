import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PublicNotFound from "@/app/(public)/not-found";
import { FinishedPanel } from "@/app/(public)/s/[token]/_components/FinishedPanel";
import { PublicStateCard } from "@/app/(public)/r/[token]/_components/PublicStateCard";
import { PublicFormStateCard } from "@/app/(public)/f/[publicId]/_components/PublicFormStateCard";
import { NotActiveCard } from "./NotActiveCard";
import { DEAD_LINK_TITLE, DEAD_LINK_TEXT } from "@/lib/labels/dead-link-text";

describe("a dead client link", () => {
  it("has one title and one sentence on every public page", () => {
    const pages = [
      renderToStaticMarkup(<PublicNotFound />),
      renderToStaticMarkup(<NotActiveCard />),
      renderToStaticMarkup(<PublicStateCard state="inactive" />),
      renderToStaticMarkup(<PublicFormStateCard kind="link-invalid" title="Intake form" />),
      renderToStaticMarkup(<FinishedPanel state={"unknown" as never} certificateId="x" />),
    ];
    for (const html of pages) {
      expect(html).toContain(DEAD_LINK_TITLE);
      expect(html).toContain(DEAD_LINK_TEXT);
    }
  });
});
