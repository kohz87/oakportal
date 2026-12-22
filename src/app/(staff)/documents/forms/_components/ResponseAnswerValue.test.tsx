import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResponseAnswerValue } from "./ResponseAnswerValue";

const PNG_DATA = "data:image/png;base64,iVBORw0KGgo=";
const SIGNATURE = { key: "sign", label: 'Sign "here"', type: "SIGNATURE" as const };
const NAME = { key: "name", label: "Name", type: "SHORT_TEXT" as const };

describe("ResponseAnswerValue", () => {
  it("shows a drawn PNG signature as an image with alt text, and the data URL only in the src", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value={PNG_DATA} fields={[SIGNATURE]} />);
    expect(html).toContain("<img");
    expect(html).toContain('src="' + PNG_DATA + '"');
    expect(html).toContain("Signature of the person who filled in the form:");
    expect(html.split("iVBORw0KGgo=").length - 1).toBe(1);
  });

  it("escapes a quote in the label inside alt", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value={PNG_DATA} fields={[SIGNATURE]} />);
    expect(html).toContain("&quot;here&quot;");
  });

  it("shows a JPEG signature as an image", () => {
    const html = renderToStaticMarkup(
      <ResponseAnswerValue field={SIGNATURE} value={"data:image/jpeg;base64,/9j/4AAQ"} fields={[SIGNATURE]} />,
    );
    expect(html).toContain("<img");
  });

  it("shows a typed signature name as text", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value="Kopi Lane" fields={[SIGNATURE]} />);
    expect(html).not.toContain("<img");
    expect(html).toContain("Kopi Lane");
  });

  it("shows a WebP signature as a sentence, never as the raw data", () => {
    const html = renderToStaticMarkup(
      <ResponseAnswerValue field={SIGNATURE} value="data:image/webp;base64,UklGRg==" fields={[SIGNATURE]} />,
    );
    expect(html).not.toContain("<img");
    expect(html).not.toContain("UklGRg==");
  });

  it("shows a text answer as text", () => {
    expect(renderToStaticMarkup(<ResponseAnswerValue field={NAME} value="Kopi Lane" fields={[NAME]} />)).toContain("Kopi Lane");
  });

  it("renders nothing for an empty signature field", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={SIGNATURE} value={null} fields={[SIGNATURE]} />);
    expect(html).not.toContain("<img");
  });
});

describe("ResponseAnswerValue company name check", () => {
  const field = { key: "co", label: "Proposed name", type: "COMPANY_NAME_CHECK" as const };
  const check = { assessment: "IDENTICAL" as const, available: false, name: "ZZ UX TEST ONE", checkedAt: "2026-12-21T05:00:00.000Z", reasonCodes: [], records: [], dataAsOf: "2026-12-21", source: "server" as const };
  it("shows the answer with the outcome of the check made when it was sent", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={field} value="ZZ UX TEST ONE" fields={[field]} nameCheck={check} />);
    expect(html).toContain("ZZ UX TEST ONE");
    expect(html).toContain("Name check: An identical or equivalent registered name was found");
  });
  it("shows just the answer when no check was stored (an older response)", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={field} value="ZZ UX TEST ONE" fields={[field]} />);
    expect(html).not.toContain("Name check");
  });
  it("lists the matching company with its UEN and speaks to staff, not to the person filling in the form", () => {
    const withMatch = { ...check, records: [{ uen: "2030000401A", entityName: "ZZ UX TEST ONE PTE. LTD.", entityStatus: "Live Company", matchType: "IDENTICAL" as const }] };
    const html = renderToStaticMarkup(<ResponseAnswerValue field={field} value="ZZ UX TEST ONE" fields={[field]} nameCheck={withMatch} />);
    expect(html).toContain("ZZ UX TEST ONE PTE. LTD.");
    expect(html).toContain("UEN 2030000401A");
    expect(html).not.toContain("provide the details");
  });
  it("does not tell staff 'You can continue' for a check that could not be made", () => {
    const html = renderToStaticMarkup(<ResponseAnswerValue field={field} value="ZZ UX TEST ONE" fields={[field]} nameCheck={{ ...check, assessment: "UNAVAILABLE" }} />);
    expect(html).toContain("could not be made");
    expect(html).not.toContain("You can continue");
  });
  it("tells staff the reason, so 'too many names' and a timeout look different", () => {
    const render = (code: string) => renderToStaticMarkup(<ResponseAnswerValue field={field} value="ZZ UX TEST ONE" fields={[field]} nameCheck={{ ...check, assessment: "UNAVAILABLE", reasonCodes: [code] }} />);
    expect(render("TOO_MANY_NAMES")).toContain("could not all be checked");
    expect(render("CHECK_TIMED_OUT")).toContain("did not finish in time");
  });
});
