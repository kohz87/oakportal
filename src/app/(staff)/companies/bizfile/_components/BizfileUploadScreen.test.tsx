import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../actions/upload-bizfile-action", () => ({ uploadBizfileAction: vi.fn() }));
vi.mock("../../../_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: vi.fn() }));

import { BizfileUploadScreen } from "./BizfileUploadScreen";

const companies = [{ id: "c1", name: "Kopi Lane Holdings Pte. Ltd." }];

describe("BizfileUploadScreen", () => {
  it("puts the settings before the file drop zone", () => {
    const html = renderToStaticMarkup(<BizfileUploadScreen companies={companies} scopeCompanyId={null} canChooseModel />);
    expect(html.indexOf("Before you choose the file")).toBeGreaterThan(-1);
    expect(html.indexOf("Before you choose the file")).toBeLessThan(html.indexOf("Drop a BizFile here"));
  });
  it("shows no AI vendor names to people who cannot manage connectors", () => {
    const html = renderToStaticMarkup(<BizfileUploadScreen companies={companies} scopeCompanyId="c1" canChooseModel={false} />);
    for (const vendor of ["Claude", "Gemini", "GPT", "Mistral"]) expect(html).not.toContain(vendor);
    expect(html).toContain('name="aiModel" value="auto"');
  });
  it("offers the model choice to people who manage connectors", () => {
    const html = renderToStaticMarkup(<BizfileUploadScreen companies={companies} scopeCompanyId="c1" canChooseModel />);
    expect(html).toContain("Claude");
  });
});
describe("BizfileUploadScreen with a top-bar company", () => {
  it("names the company the file is for", () => {
    const html = renderToStaticMarkup(<BizfileUploadScreen companies={companies} scopeCompanyId="c1" canChooseModel={false} />);
    expect(html).toContain("For Kopi Lane Holdings Pte. Ltd. · change it in the top bar");
    expect(html).toContain('form="bizfile-form" name="companyId" value="c1"');
  });
  it("asks for the company when the top-bar one is not among the choices", () => {
    const html = renderToStaticMarkup(<BizfileUploadScreen companies={companies} scopeCompanyId="gone" canChooseModel={false} />);
    expect(html).not.toContain("undefined ·");
    expect(html).not.toContain("change it in the top bar");
    expect(html).not.toContain('value="gone"');
    expect(html).toContain("Choose a company");
  });
});
