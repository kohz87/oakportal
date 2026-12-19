import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TogglePill } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { FilingDestinationInfo } from "../_lib/filing-destination";
import { DocumentFilingSection, type DocumentFilingSectionProps } from "./DocumentFilingSection";

const destination: FilingDestinationInfo = { company: "ZZ UX TEST Company", crumbs: ["Clients", "ZZ UX TEST Folder", "Signed documents", "2026"], linked: true };

function props(overrides: Partial<DocumentFilingSectionProps>): DocumentFilingSectionProps {
  return { sharePointOn: true, destination, ...overrides };
}

describe("DocumentFilingSection", () => {
  it("when SharePoint is on: says what it does, shows the destination, and the switch is set and disabled", () => {
    const tree = DocumentFilingSection(props({}));
    const html = renderToStaticMarkup(<DocumentFilingSection {...props({})} />);
    expect(html).toContain("Document filing");
    expect(html).toContain("Automatically file completed envelopes.");
    expect(html).toContain("Automatically file completed envelopes. Set for the whole workspace in Setup › Connectors › Microsoft 365.");
    // The reason is visible text, not only a hover title.
    expect(html).not.toContain("title=");
    expect(html).toContain("Filing destination");
    expect(html).toContain("ZZ UX TEST Company");
    expect(html).toContain("Signed documents");
    const [toggle] = findElements(tree, (el) => el.type === TogglePill);
    expect(toggle.props.checked).toBe(true);
    expect(toggle.props.disabled).toBe(true);
  });

  it("when SharePoint is off: gives the reason, not the destination, and the switch is off and disabled", () => {
    const tree = DocumentFilingSection(props({ sharePointOn: false }));
    const html = renderToStaticMarkup(<DocumentFilingSection {...props({ sharePointOn: false })} />);
    expect(html).toContain("Not available: SharePoint is switched off in Setup › Connectors › Microsoft 365.");
    expect(html).not.toContain("Filing destination");
    const [toggle] = findElements(tree, (el) => el.type === TogglePill);
    expect(toggle.props.checked).toBe(false);
    expect(toggle.props.disabled).toBe(true);
  });

  it("always has the vault line", () => {
    expect(renderToStaticMarkup(<DocumentFilingSection {...props({})} />)).toContain("A copy is always kept in the document vault.");
    expect(renderToStaticMarkup(<DocumentFilingSection {...props({ sharePointOn: false })} />)).toContain("A copy is always kept in the document vault.");
  });
});
