import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ResponseAiCard } from "./ResponseAiCard";

describe("ResponseAiCard", () => {
  it("says no issues were found when a connector is set up", () => {
    expect(renderToStaticMarkup(<ResponseAiCard flags={[]} hasAiConnector />)).toContain("No issues found.");
  });

  it("says AI review is off, not clean, when no connector is set up", () => {
    const html = renderToStaticMarkup(<ResponseAiCard flags={[]} hasAiConnector={false} />);
    expect(html).toContain("AI review is off");
    expect(html).not.toContain("No issues found");
  });

  it("offers the Setup link only to someone who may change connectors", () => {
    expect(renderToStaticMarkup(<ResponseAiCard flags={[]} hasAiConnector={false} canSetUpConnector />)).toContain("/setup/connectors");
    const plain = renderToStaticMarkup(<ResponseAiCard flags={[]} hasAiConnector={false} />);
    expect(plain).not.toContain("/setup/connectors");
    expect(plain).toContain("Ask an administrator");
  });

  it("still lists flags found without a connector", () => {
    expect(renderToStaticMarkup(<ResponseAiCard flags={["Name does not match"]} hasAiConnector={false} />)).toContain("Name does not match");
  });
});
