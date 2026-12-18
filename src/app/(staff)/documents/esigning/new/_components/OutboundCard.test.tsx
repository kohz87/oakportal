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

  it("lists each person closed, with what they receive inside and no mail previews, and says when email is off", async () => {
    const person = {
      key: "r1", name: "Mei Ling Tan", address: "mei.ling@kopi.example", receives: [{ text: "Invitation email now" }, { text: "Signs", documents: ["Lease.pdf", "Annex.pdf"] }],
    };
    vi.mocked(loadOutboundPlanAction).mockResolvedValue({ ok: true, mailOff: true, senderMailed: true, linksOn: true, people: [person] });
    expect(render()).toContain("Loading...");
    await settle();
    const html = render();
    for (const text of ["Mei Ling Tan", "mei.ling@kopi.example", "Invitation email now", "<li>Lease.pdf</li><li>Annex.pdf</li>", "nothing will leave this computer"]) {
      expect(html).toContain(text);
    }
    // Name and address are the summary; the details start closed.
    expect(html).toContain('<details class="esg-who"><summary><b>Mei Ling Tan</b><span>mei.ling@kopi.example</span></summary>');
    expect(html.split("<details").length - 1).toBe(1);
    expect(html).not.toContain("Preview");
    // Nothing is sent, so nothing is promised about who gets files or links.
    for (const gone of ["The sender", "too large to attach"]) expect(html).not.toContain(gone);
  });

  it("says so when the call itself fails, instead of loading for ever", async () => {
    vi.mocked(loadOutboundPlanAction).mockRejectedValue(new Error("offline"));
    render();
    await settle();
    const html = render();
    expect(html).toContain("The list could not be loaded.");
    expect(html).not.toContain("Loading...");
  });

  const plan = (senderMailed: boolean, linksOn: boolean) => ({
    ok: true as const,
    mailOff: false,
    senderMailed,
    linksOn,
    people: [{ key: "sender", name: "Priya Nair", address: "priya@kopi.example", receives: [{ text: "As the sender: every document" }] }],
  });

  it("never says the sender gets nothing above the row that lists what they get", async () => {
    vi.mocked(loadOutboundPlanAction).mockResolvedValue(plan(true, true));
    render();
    await settle();
    const html = render();
    expect(html).toContain("As the sender: every document");
    expect(html).not.toContain("no automatic copy");
    expect(html.split("Files too large to attach").length - 1).toBe(1);
  });

  it("promises the sender nothing with no usable address, and says when large files cannot be linked", async () => {
    vi.mocked(loadOutboundPlanAction).mockResolvedValue(plan(false, false));
    render();
    await settle();
    const html = render();
    expect(html).not.toContain("always gets");
    expect(html).toContain("Files too large to attach cannot be linked: no public address is set up.");
  });
});
