import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DraftNextSteps, type DraftNextStepsProps } from "./DraftNextSteps";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/components/ui/useToast", () => ({ useToast: () => ({ toast: () => {} }) }));
vi.mock("../../generated/[id]/actions/finalise-generated-action", () => ({ finaliseGeneratedAction: async () => ({ ok: true }) }));

const envelope = { busy: false, start: async () => {} };
const render = (props: Partial<DraftNextStepsProps>) => renderToStaticMarkup(<DraftNextSteps documentId="g1" isDraft leave={async () => true} envelope={null} openHref={null} canSend {...props} />);

describe("what follows on Save", () => {
  it("a draft can be finalised, and goes to e-signing with the documents made with it", () => {
    const html = render({ envelope });
    expect(html).toContain("Finalise</button>");
    expect(html).toContain("Create envelope in e-signing</button>");
    expect(html).not.toContain("Finalise it first");
  });

  it("one without a batch is finalised first, and then sent by itself", () => {
    expect(render({})).toContain("Finalise it first");
    const html = render({ isDraft: false });
    expect(html).toContain('href="/documents/esigning/new?generated=g1&amp;back=%2Fdocuments%2Fgenerated%2Fg1"');
    expect(html).not.toContain("Finalise");
  });

  it("one that is in an envelope opens it instead of making another", () => {
    const html = render({ envelope, isDraft: false, openHref: "/documents/esigning/new?envelope=e1" });
    expect(html).toContain('href="/documents/esigning/new?envelope=e1"');
    expect(html).not.toContain("Create envelope");
  });

  // Regression (S5): somebody else than who began it got a new envelope in e-signing, so the documents stood in two drafts.
  it("one whose envelope is half made goes on with that one", () => {
    const html = render({ isDraft: false, isHalf: true, openHref: "/documents/esigning/new?envelope=e1" });
    expect(html).toContain("Finish the envelope</a>");
    expect(html).not.toContain("generated=g1&amp;");
  });

  it("offers no envelope to somebody who may not make one", () => {
    expect(render({ canSend: false, envelope })).not.toContain("envelope");
  });
});
