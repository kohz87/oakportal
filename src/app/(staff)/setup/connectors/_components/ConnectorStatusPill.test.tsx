import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConnectorStatusPill } from "./ConnectorStatusPill";

describe("ConnectorStatusPill", () => {
  it("shows Default for the default connector, and no In use pill", () => {
    const html = renderToStaticMarkup(<ConnectorStatusPill status="ENABLED" isDefault inUse />);
    expect(html).toContain("Default");
    expect(html).not.toContain("In use");
  });

  it("shows In use for the connector the features use when it is not the default", () => {
    const html = renderToStaticMarkup(<ConnectorStatusPill status="ENABLED" isDefault={false} inUse />);
    expect(html).toContain("Enabled");
    expect(html).toContain("In use");
    expect(html).not.toContain("Default");
  });

  it("shows neither when the connector is neither", () => {
    const html = renderToStaticMarkup(<ConnectorStatusPill status="ENABLED" isDefault={false} />);
    expect(html).not.toContain("In use");
    expect(html).not.toContain("Default");
  });
});
