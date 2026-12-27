import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { MissingAgreement } from "./MissingAgreement";
import { SetupAgreementCard } from "./SetupAgreementCard";

const LONG = "ZZ UX TEST Engagement letter for corporate secretarial, accounting and tax work of the whole group, renewed for the coming year";
const card = (options: object[]) => {
  const company = { agreements: { t1: { chosen: null, options, readable: true } } };
  const props = { at: { companyId: "a", templateId: "t1" }, state: { own: {} }, company, companyName: () => "ZZ Company", change: vi.fn(), documents: { companies: { a: company }, opened: () => ({ a: company }), loading: null, read: vi.fn() } };
  return renderToStaticMarkup(<SetupAgreementCard {...(props as unknown as ComponentProps<typeof SetupAgreementCard>)} />);
};

it("each agreement to choose from has its whole name on lines of its own, never in a box that cuts it", () => {
  const html = card([{ id: "x", title: LONG, agreementDate: null, status: "DRAFT" }, { id: "y", title: "ZZ Other", agreementDate: null, status: "ACTIVE" }]);
  expect(html).toContain(LONG);
  expect(html.match(/type="radio"/g)).toHaveLength(2);
  expect(html).not.toContain("<select");
});

it("without one there is nothing to choose, and it is said in the document's own place, once, with who can start one for somebody who may not", () => {
  expect(card([])).toBe("");
  const missing = (onStart: (() => void) | null) => renderToStaticMarkup(<MissingAgreement document="ZZ Letter" company="ZZ Kopi Lane Pte. Ltd." onStart={onStart} onLook={vi.fn()} />);
  expect(missing(vi.fn())).toContain("ZZ Kopi Lane has no service agreement yet. The ZZ Letter needs one.");
  expect(missing(vi.fn())).toContain("Start an agreement");
  expect(missing(null)).not.toContain("Start an agreement");
  expect(missing(null)).toContain("Ask an administrator");
});
