import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FormError } from "./FormError";

const lines = (html: string): string[] => [...html.matchAll(/<div>([^<]*)<\/div>/g)].map((match) => match[1]!);

describe("FormError", () => {
  const two = { ok: false as const, error: "2 fields need attention", fieldErrors: { name: ["Enter a name."], email: ["Enter a valid email address."] } };
  it("is an empty alert when there is no error", () => {
    expect(lines(renderToStaticMarkup(<FormError state={null} />))).toEqual([]);
    expect(renderToStaticMarkup(<FormError state={{ ok: true }} />)).toContain('role="alert"');
  });
  it("one wrong field: only its message", () => {
    expect(lines(renderToStaticMarkup(<FormError state={{ ok: false as const, error: "Enter a name.", fieldErrors: { name: ["Enter a name."] } }} />))).toEqual(["Enter a name."]);
  });
  it("two wrong fields: the count, then each message once", () => {
    expect(lines(renderToStaticMarkup(<FormError state={two} />))).toEqual(["2 fields need attention", "Enter a name.", "Enter a valid email address."]);
  });
  it("shownKeys leaves out what the form renders inline", () => {
    expect(lines(renderToStaticMarkup(<FormError state={two} shownKeys={["name"]} />))).toEqual(["2 fields need attention", "Enter a valid email address."]);
  });
  it("summaryOnly shows the count alone, and nothing for one field", () => {
    expect(lines(renderToStaticMarkup(<FormError state={two} summaryOnly />))).toEqual(["2 fields need attention"]);
    expect(lines(renderToStaticMarkup(<FormError state={{ ok: false as const, error: "Enter a name.", fieldErrors: { name: ["Enter a name."] } }} summaryOnly />))).toEqual([]);
  });
  it("lists each missing connector secret with a count", () => {
    const state = { ok: false as const, error: "2 fields need attention", fieldErrors: { apiKey: ["Enter the API key."], clientSecret: ["Enter the client secret."] } };
    expect(lines(renderToStaticMarkup(<FormError state={state} />))).toEqual(["2 fields need attention", "Enter the API key.", "Enter the client secret."]);
  });
  it("a non-field error shows as it is, and a field message equal to it shows once", () => {
    expect(lines(renderToStaticMarkup(<FormError state={{ ok: false as const, error: "Company not found.", fieldErrors: {} }} />))).toEqual(["Company not found."]);
    expect(lines(renderToStaticMarkup(<FormError state={{ ok: false as const, error: "Enter an amount such as 220.00", fieldErrors: { amount: ["Enter an amount such as 220.00"] } }} />))).toEqual(["Enter an amount such as 220.00"]);
  });
});
