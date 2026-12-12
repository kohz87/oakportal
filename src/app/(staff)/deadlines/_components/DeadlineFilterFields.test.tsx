import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type PickerProps = { onChange: (id: string) => void; clearOnEmpty?: boolean };
const h = vi.hoisted(() => ({ setFilter: vi.fn(), picker: {} as PickerProps, assign: vi.fn() }));
vi.mock("@/components/ui", async (orig) => ({ ...(await orig<typeof import("@/components/ui")>()), useUrlFilter: () => h.setFilter }));
vi.mock("@/app/(staff)/_shared/CompanyPicker", () => ({
  CompanyPicker: (props: PickerProps) => {
    h.picker = props;
    return null;
  },
}));
import { DeadlineFilterFields } from "./DeadlineFilterFields";

const search = { view: "table" as const, page: 1, companyId: "co1", status: "OPEN" as const };
const companies = [{ value: "co1", label: "Harbourline Logistics" }];

describe("DeadlineFilterFields", () => {
  beforeEach(() => {
    h.setFilter.mockClear();
    h.assign.mockClear();
    renderToStaticMarkup(<DeadlineFilterFields search={search} companies={companies} owners={[]} />);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("clears the header company too when All clients is picked, instead of falling back to it", () => {
    vi.stubGlobal("window", { location: { assign: h.assign } });
    h.picker.onChange("");
    expect(h.assign).toHaveBeenCalledWith("/company-scope/clear?next=" + encodeURIComponent("/deadlines?view=table&status=OPEN"));
    expect(h.setFilter).not.toHaveBeenCalled();
  });

  it("does not reload the page for All clients when no client is picked", () => {
    renderToStaticMarkup(<DeadlineFilterFields search={{ view: "table", page: 1 }} companies={companies} owners={[]} />);
    vi.stubGlobal("window", { location: { assign: h.assign } });
    h.picker.onChange("");
    expect(h.assign).not.toHaveBeenCalled();
    expect(h.setFilter).toHaveBeenCalledWith("companyId", "", ["page", "deadline"]);
  });

  it("applies a picked client as a filter, from the first page", () => {
    vi.stubGlobal("window", { location: { assign: h.assign } });
    h.picker.onChange("co2");
    expect(h.setFilter).toHaveBeenCalledWith("companyId", "co2", ["page", "deadline"]);
    expect(h.assign).not.toHaveBeenCalled();
  });

  it("does not clear the header company when the client box is emptied to type a new search", () => {
    expect(h.picker.clearOnEmpty).toBe(false);
  });

  it("offers No owner among the owner choices", () => {
    const html = renderToStaticMarkup(<DeadlineFilterFields search={search} companies={companies} owners={[]} />);
    expect(html).toContain('value="none"');
    expect(html).toContain("No owner");
  });
});
