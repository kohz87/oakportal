import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { WizardSigner } from "../_lib/wizard-types";
import { SignerRow } from "./SignerRow";

vi.mock("../actions/save-signer-email-action", () => ({ saveSignerEmailAction: async () => ({ ok: true }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

const signer: WizardSigner = {
  id: "s1",
  name: "Mei Ling Tan",
  role: "Director",
  email: "mei.ling@kopi.example",
  address: "1 Made-up Road",
  contactId: "contact-1",
  officerId: null,
  group: "A",
};

function render(patch: Partial<WizardSigner>, index: number, count: number, order: "Parallel" | "Sequential" = "Sequential") {
  return renderToStaticMarkup(
    <SignerRow
      signer={{ ...signer, ...patch }}
      index={index}
      count={count}
      colour="var(--signer-0)"
      order={order}
      others={[]}
      onGroup={() => undefined}
      onMove={() => undefined}
      onEdit={() => undefined}
      onRemove={() => undefined}
      onPending={() => undefined}
    />,
  );
}

describe("SignerRow", () => {
  it("shows the name, role and email", () => {
    const markup = render({}, 0, 2);
    expect(markup).toContain("Mei Ling Tan");
    expect(markup).toContain("Director");
    expect(markup).toContain("mei.ling@kopi.example");
  });

  it("shows No email when the signer has none", () => {
    expect(render({ email: "" }, 0, 1)).toContain("No email");
  });

  it("never shows the address or any link wording", () => {
    const markup = render({}, 0, 2);
    expect(markup).not.toContain("1 Made-up Road");
    expect(markup.toLowerCase()).not.toContain("link");
  });

  it("in sequential order shows Earlier and Later, with the ends disabled", () => {
    const first = render({}, 0, 2);
    expect(first).toMatch(/<button[^>]*disabled=""[^>]*>\s*Earlier/);
    expect(first).not.toMatch(/<button[^>]*disabled=""[^>]*>\s*Later/);
    const last = render({}, 1, 2);
    expect(last).toMatch(/<button[^>]*disabled=""[^>]*>\s*Later/);
    expect(last).not.toMatch(/<button[^>]*disabled=""[^>]*>\s*Earlier/);
  });

  it("has Edit and Remove", () => {
    const markup = render({}, 0, 1, "Parallel");
    expect(markup).toContain(">Edit<");
    expect(markup).toContain(">Remove<");
  });
});
