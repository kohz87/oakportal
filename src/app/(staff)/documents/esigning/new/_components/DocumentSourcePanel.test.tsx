import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PickerDocument } from "../_lib/picker-types";

// The component's search query is the first state in the render that starts as "", so the test presets it through the mocked useState.
// The preset is used once: a child that also starts a state as "" gets its own.
const ctl = vi.hoisted(() => ({ q: null as string | null }));
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: (initial: unknown) => {
      if (initial !== "" || ctl.q === null) return actual.useState(initial);
      const preset = ctl.q;
      ctl.q = null;
      return [preset, () => undefined];
    },
  };
});
vi.mock("./SharePointPicker", () => ({ SharePointPicker: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/documents/esigning/new",
  useSearchParams: () => new URLSearchParams(),
}));

import { DocumentSourcePanel } from "./DocumentSourcePanel";

const register: PickerDocument = {
  id: "d1",
  name: "Register of members.pdf",
  companyId: null,
  companyName: null,
  detail: "Other",
  blockedReason: null,
};

function render(vaultRows: PickerDocument[]): string {
  return renderToStaticMarkup(
    <DocumentSourcePanel
      vaultRows={vaultRows}
      generatedRows={[]}
      addedSourceIds={new Set()}
      busy={false}
      onPick={() => {}}
      onUpload={() => {}}
      onAddSharePoint={() => {}}
      envelopeId={null}
      companyId={null}
      sharePointOn={false}
    />,
  );
}

beforeEach(() => {
  ctl.q = null;
});

describe("DocumentSourcePanel", () => {
  it("says no vault documents match a search, and offers Clear search", () => {
    ctl.q = "zzz";
    const html = render([register]);
    expect(html).toContain("No vault documents match “zzz”");
    expect(html).toContain("Clear search");
    expect(html).not.toContain("Nothing in this vault yet");
  });

  it("says the vault is empty only when nothing is searched", () => {
    const html = render([]);
    expect(html).toContain("Nothing in this vault yet");
    expect(html).not.toContain("Clear search");
  });
});
