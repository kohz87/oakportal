import { describe, expect, it } from "vitest";
import { newMenuHref } from "./new-menu-href";

const WIZARD = "/documents/esigning/new";

describe("newMenuHref", () => {
  it("returns the wizard link with the company and the page it came from", () => {
    expect(newMenuHref(WIZARD, "/companies/c1", "tab=signing")).toBe(
      "/documents/esigning/new?company=c1&back=%2Fcompanies%2Fc1%3Ftab%3Dsigning",
    );
  });

  it("returns back only when the page is not a company's", () => {
    expect(newMenuHref(WIZARD, "/tasks", "")).toBe("/documents/esigning/new?back=%2Ftasks");
  });

  it("does not take a company from the new-company page", () => {
    expect(newMenuHref(WIZARD, "/companies/new", "")).toBe("/documents/esigning/new?back=%2Fcompanies%2Fnew");
  });

  it("does not take a company from the BizFile page", () => {
    expect(newMenuHref(WIZARD, "/companies/bizfile", "")).not.toContain("company=");
  });

  it("leaves another link unchanged", () => {
    expect(newMenuHref("/contacts/new", "/tasks", "")).toBe("/contacts/new");
  });

  it("leaves the link unchanged when the pathname is not known", () => {
    expect(newMenuHref(WIZARD, null, "")).toBe(WIZARD);
  });

  it("leaves the link unchanged on the wizard itself", () => {
    expect(newMenuHref(WIZARD, "/documents/esigning/new", "envelope=e1")).toBe(WIZARD);
  });

  it("leaves the link unchanged on the plain e-signing list, but not when it has a search", () => {
    expect(newMenuHref(WIZARD, "/documents/esigning", "")).toBe(WIZARD);
    expect(newMenuHref(WIZARD, "/documents/esigning", "q=ann")).toBe("/documents/esigning/new?back=%2Fdocuments%2Fesigning%3Fq%3Dann");
  });
});
