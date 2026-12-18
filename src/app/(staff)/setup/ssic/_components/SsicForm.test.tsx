import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SsicForm } from "./SsicForm";

// The shared form hook is replaced so a test can hand the form a returned result (errors or success) without a server round trip.
const mocks = vi.hoisted(() => ({ state: null as unknown }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({
  useKeptForm: () => ({ state: mocks.state, pending: false, blocked: false, formProps: {} }),
}));
vi.mock("../actions/save-ssic-action", () => ({ saveSsicAction: vi.fn() }));

afterEach(() => {
  mocks.state = null;
});

describe("SsicForm", () => {
  it("adds a code with an empty code box and no id", () => {
    const html = renderToStaticMarkup(<SsicForm onDone={() => {}} />);
    expect(html).toContain('name="code"');
    expect(html).toContain("Add code");
    expect(html).not.toContain('name="ssicId"');
  });

  it("carries the id of the code being edited", () => {
    const html = renderToStaticMarkup(<SsicForm ssic={{ id: "s1", code: "62011", description: "Software development" }} onDone={() => {}} />);
    expect(html).toContain('name="ssicId" value="s1"');
    expect(html).toContain('value="62011"');
    expect(html).toContain("Companies that already hold the old code keep it.");
  });

  it("shows a returned field error beside its field and in the summary line, and keeps the typed values", () => {
    mocks.state = { ok: false, error: "Enter the 5-digit SSIC code, for example 62011.", fieldErrors: { code: ["Enter the 5-digit SSIC code, for example 62011."] } };
    const html = renderToStaticMarkup(<SsicForm ssic={{ id: "s1", code: "6201", description: "Software development" }} onDone={() => {}} />);
    expect(html).toContain('data-field-error="code"');
    expect(html).toContain("Enter the 5-digit SSIC code, for example 62011.");
    expect(html).toContain('value="6201"');
  });
});
