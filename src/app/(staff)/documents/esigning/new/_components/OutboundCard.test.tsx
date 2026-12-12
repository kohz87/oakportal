import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadOutboundPlanAction } from "../actions/load-outbound-plan-action";
import { OutboundCard } from "./OutboundCard";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("../actions/load-outbound-plan-action", () => ({ loadOutboundPlanAction: vi.fn() }));

describe("OutboundCard", () => {
  const render = () => {
    hooks.next = 0;
    return renderToStaticMarkup(OutboundCard({ envelopeId: "e1" }));
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

  beforeEach(() => {
    hooks.slots.length = 0;
    vi.mocked(loadOutboundPlanAction).mockReset();
  });

  it("lists each person, what they receive and the text of each mail, and says when email is off", async () => {
    const person = {
      key: "r1", name: "Mei Ling Tan", address: "mei.ling@kopi.example", receives: ["Invitation email now"],
      previews: [{ label: "Invitation", subject: "Please sign: Share transfer", text: "Hello Mei Ling" }],
    };
    vi.mocked(loadOutboundPlanAction).mockResolvedValue({ ok: true, mailOff: true, people: [person] });
    expect(render()).toContain("Loading...");
    await settle();
    const html = render();
    for (const text of ["Mei Ling Tan", "mei.ling@kopi.example", "Invitation email now", "Preview: Invitation", "Hello Mei Ling", "nothing will leave this computer", "The sender gets no automatic copy unless they are in this list."]) {
      expect(html).toContain(text);
    }
  });

  it("says so when the call itself fails, instead of loading for ever", async () => {
    vi.mocked(loadOutboundPlanAction).mockRejectedValue(new Error("offline"));
    render();
    await settle();
    const html = render();
    expect(html).toContain("The list could not be loaded.");
    expect(html).not.toContain("Loading...");
  });
});
