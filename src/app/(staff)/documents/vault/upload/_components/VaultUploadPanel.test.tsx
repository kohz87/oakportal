import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { VaultUploadPanel } from "./VaultUploadPanel";

vi.mock("@/app/(staff)/_shared/search-company-options-action", () => ({ searchCompanyOptionsAction: vi.fn() }));
vi.mock("../../actions/upload-vault-file-action", () => ({ uploadVaultFileAction: vi.fn() }));
vi.mock("@/components/ui/UnsavedChangesGuard", () => ({ UnsavedChangesGuard: () => null }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

describe("VaultUploadPanel", () => {
  it("opens with the given company chosen", () => {
    const html = renderToStaticMarkup(
      <VaultUploadPanel
        companies={[{ id: "c1", name: "Kopi Lane Holdings Pte. Ltd." }]}
        categories={[]}
        models={{ models: [] } as never}
        initialCompanyId="c1"
      />,
    );
    expect(html).toContain('name="companyId" value="c1"');
    expect(html).toContain('value="Kopi Lane Holdings Pte. Ltd."');
  });

  it("offers Upload without AI extraction only when a model is set up", () => {
    const render = (models: unknown[]) =>
      renderToStaticMarkup(<VaultUploadPanel companies={[]} categories={[]} models={{ models } as never} />);
    expect(render(["model-one"])).toContain("Upload without AI extraction");
    expect(render([])).not.toContain("Upload without AI extraction");
  });
});
