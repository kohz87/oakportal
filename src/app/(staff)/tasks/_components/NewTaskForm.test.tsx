import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui";
import { NewTaskForm } from "./NewTaskForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../actions/create-task-action", () => ({ createTaskAction: vi.fn() }));
// The company picker's search action loads the database client; the test renders with no company search.
vi.mock("../../_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: vi.fn() }));

describe("NewTaskForm", () => {
  // The two entry points: the Tasks list picks a company, a company's page has it filled in.
  it.each([
    ["the Tasks list", { companies: [{ value: "c1", label: "Kopi Lane Holdings" }] }],
    ["a company's page", { companies: null, fixedCompany: { id: "c1", name: "Kopi Lane Holdings" } }],
  ])("leaves the title optional when opened from %s", (_name, entry) => {
    const html = renderToStaticMarkup(
      <ToastProvider>
        <NewTaskForm {...entry} owners={[]} pipelines={[]} defaultPipelineId="" onDone={() => {}} onCancel={() => {}} />
      </ToastProvider>,
    );
    const title = html.match(/<input[^>]*name="title"[^>]*>/)?.[0] ?? "";
    expect(html).toContain("Title (optional)");
    expect(title).toContain("Filled in for you if left empty");
    expect(title).not.toContain("required");
  });

  it("preselects the pipeline version by id and describes the chosen pipeline", () => {
    const html = renderToStaticMarkup(
      <ToastProvider>
        <NewTaskForm
          companies={null}
          fixedCompany={{ id: "c1", name: "Kopi Lane Holdings" }}
          owners={[]}
          pipelines={[
            { value: "v1", label: "Client Onboarding · version 1 · created 3 Mar 2026", stages: [{ name: "Old step", actionType: "MANUAL" }] },
            { value: "v2", label: "Client Onboarding · version 1 · created 6 May 2026", stages: [{ name: "New step", actionType: "MANUAL" }] },
          ]}
          defaultPipelineId="v2"
          onDone={() => {}}
          onCancel={() => {}}
        />
      </ToastProvider>,
    );
    expect(html).toMatch(/<option value="v2"[^>]*selected/);
    expect(html).not.toMatch(/<option value="v1"[^>]*selected/);
    expect(html).toContain("New step (Manual task)");
    expect(html).not.toContain("Old step");
    // Each sending sentence is on a line of its own.
    expect(html).toMatch(/>Creating the task sends no email[^<]*Score\.<\/p><p/);
  });
});
