import { describe, expect, it } from "vitest";
import { contactDetailForCompany } from "./contact-detail-for-company";

const row = (detailType: string, value: string, extra: { isPrimary?: boolean; companyId?: string | null } = {}) => ({ detailType, value, ...extra });
const wei = [
  row("EMAIL", "wei@zz-main.example", { isPrimary: true }),
  row("PHONE", "+65 8000 0001", { isPrimary: true }),
  row("EMAIL", "wei@zz-harbour.example", { companyId: "harbour" }),
  row("PHONE", "+65 8000 0002", { companyId: "harbour" }),
];

describe("contactDetailForCompany", () => {
  it("uses the company's email over Main", () => {
    expect(contactDetailForCompany({ details: wei }, "EMAIL", "harbour")).toBe("wei@zz-harbour.example");
  });

  it("uses the company's phone over Main", () => {
    expect(contactDetailForCompany({ details: wei }, "PHONE", "harbour")).toBe("+65 8000 0002");
  });

  it("prefers the primary company row, then the earlier one", () => {
    const details = [row("EMAIL", "second@zz-harbour.example", { companyId: "harbour" }), row("EMAIL", "primary@zz-harbour.example", { companyId: "harbour", isPrimary: true })];
    expect(contactDetailForCompany({ details }, "EMAIL", "harbour")).toBe("primary@zz-harbour.example");
    expect(contactDetailForCompany({ details: details.slice(0, 1) }, "EMAIL", "harbour")).toBe("second@zz-harbour.example");
  });

  it("takes Main over another company's row", () => {
    expect(contactDetailForCompany({ details: wei }, "EMAIL", "other")).toBe("wei@zz-main.example");
  });

  it("falls back to another company's detail only when there is nothing general, with or without a company", () => {
    const details = [row("EMAIL", "wei@zz-harbour.example", { companyId: "harbour" })];
    expect(contactDetailForCompany({ details }, "EMAIL", "other")).toBe("wei@zz-harbour.example");
    expect(contactDetailForCompany({ details }, "EMAIL", null)).toBe("wei@zz-harbour.example");
    expect(contactDetailForCompany({ details: [...details, row("EMAIL", "wei@zz-home.example")] }, "EMAIL", "other")).toBe("wei@zz-home.example");
  });

  it("gives Main when there is no company", () => {
    expect(contactDetailForCompany({ details: wei }, "EMAIL", null)).toBe("wei@zz-main.example");
  });

  it("gives the Main phone when the company has none", () => {
    expect(contactDetailForCompany({ details: [row("PHONE", "+65 8000 0001", { isPrimary: true })] }, "PHONE", "harbour")).toBe("+65 8000 0001");
  });

  it("gives an empty string when nothing is saved", () => {
    expect(contactDetailForCompany({ details: [] }, "EMAIL", "harbour")).toBe("");
    expect(contactDetailForCompany({ details: [] }, "PHONE", null)).toBe("");
  });
});
