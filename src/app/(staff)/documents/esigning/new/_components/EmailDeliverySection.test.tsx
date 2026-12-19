import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { WizardDelivery } from "../_lib/wizard-types";
import { EmailDeliverySection, type EmailDeliverySectionProps } from "./EmailDeliverySection";
import { ToggleRow } from "./ToggleRow";

const delivery = { notifySignersOnCompletion: true, copyCcOnCompletion: true } as WizardDelivery;

describe("EmailDeliverySection", () => {
  const props = (overrides: Partial<EmailDeliverySectionProps>): EmailDeliverySectionProps => ({
    delivery,
    copyCount: 0,
    senderMailed: true,
    linksOn: true,
    onChange: vi.fn(),
    cc: <p>ZZ UX TEST CC list</p>,
    ...overrides,
  });
  const toggles = (tree: ReturnType<typeof EmailDeliverySection>) => findElements(tree, (el) => el.type === ToggleRow);

  it("has the Email delivery label, the two switches with their wording, and the info line", () => {
    const html = renderToStaticMarkup(<EmailDeliverySection {...props({})} />);
    expect(html).toContain("Email delivery");
    expect(html).toContain("Send signed copies to signers");
    expect(html).toContain("Each signer receives only the documents they are allowed to see.");
    expect(html).toContain("Send a copy to CC");
    expect(html).toContain("Signed copies include the certificate of completion.");
    expect(html).toContain("Large files are delivered via download links.");
    expect(html).toContain("You always get a copy as the sender.");
    expect(html).not.toContain("attached");
  });

  it("counts recipients: none, one, two", () => {
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ copyCount: 0 })} />)).toContain("No recipients yet");
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ copyCount: 1 })} />)).toContain("1 recipient");
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ copyCount: 2 })} />)).toContain("2 recipients");
  });

  it("passes each switch's new value to onChange", () => {
    const onChange = vi.fn();
    const [signers, cc] = toggles(EmailDeliverySection(props({ onChange })));
    (signers.props.onChange as (next: boolean) => void)(false);
    expect(onChange).toHaveBeenLastCalledWith({ notifySignersOnCompletion: false });
    (cc.props.onChange as (next: boolean) => void)(false);
    expect(onChange).toHaveBeenLastCalledWith({ copyCcOnCompletion: false });
  });

  it("shows the CC list when the switch is on, and hides it when off with no one in CC", () => {
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ delivery: { ...delivery, copyCcOnCompletion: true } })} />)).toContain("ZZ UX TEST CC list");
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ delivery: { ...delivery, copyCcOnCompletion: false }, copyCount: 0 })} />)).not.toContain("ZZ UX TEST CC list");
  });

  it("still shows the CC list when the switch is off but one person is in CC", () => {
    const html = renderToStaticMarkup(<EmailDeliverySection {...props({ delivery: { ...delivery, copyCcOnCompletion: false }, copyCount: 1 })} />);
    expect(html).toContain("ZZ UX TEST CC list");
  });

  it("says the sender gets a copy only when they have an address to be mailed at", () => {
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ senderMailed: true })} />)).toContain("You always get a copy as the sender.");
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ senderMailed: false })} />)).not.toContain("as the sender");
  });

  it("says large files go by download links only when links are available", () => {
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ linksOn: true })} />)).toContain("Large files are delivered via download links.");
    expect(renderToStaticMarkup(<EmailDeliverySection {...props({ linksOn: false })} />)).not.toContain("download links");
  });
});
