import { describe, expect, it } from "vitest";
import { mainContactDetail } from "./main-contact-detail";

const email = (value: string, extra: { isPrimary?: boolean; companyId?: string | null } = {}) => ({ detailType: "EMAIL", value, ...extra });

describe("mainContactDetail", () => {
  it("picks the primary general email over an earlier one", () => {
    const details = [email("first@zz-test.example"), email("main@zz-test.example", { isPrimary: true })];
    expect(mainContactDetail(details, "EMAIL")?.value).toBe("main@zz-test.example");
  });

  it("gives the first general one when none is primary", () => {
    const details = [email("first@zz-test.example"), email("second@zz-test.example")];
    expect(mainContactDetail(details, "EMAIL")?.value).toBe("first@zz-test.example");
  });

  it("never picks a primary company-tied row over a general one", () => {
    const details = [email("company@zz-test.example", { isPrimary: true, companyId: "co1" }), email("general@zz-test.example")];
    expect(mainContactDetail(details, "EMAIL")?.value).toBe("general@zz-test.example");
  });

  it("gives undefined when the only rows are tied to a company", () => {
    const details = [email("company@zz-test.example", { isPrimary: true, companyId: "co1" })];
    expect(mainContactDetail(details, "EMAIL")).toBeUndefined();
  });

  it("ignores rows of the other type", () => {
    const details = [{ detailType: "PHONE", value: "+65 8000 0001", isPrimary: true }, email("wei@zz-test.example")];
    expect(mainContactDetail(details, "EMAIL")?.value).toBe("wei@zz-test.example");
    expect(mainContactDetail(details, "PHONE")?.value).toBe("+65 8000 0001");
  });

  it("gives undefined for no rows", () => {
    expect(mainContactDetail([], "PHONE")).toBeUndefined();
  });
});
