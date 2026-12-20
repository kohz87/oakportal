import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthCard } from "./AuthCard";

describe("AuthCard", () => {
  it("by default shows the Oakportal mark in the 440px card", () => {
    const out = renderToStaticMarkup(<AuthCard title="Sign in">x</AuthCard>);
    expect(out).toContain("Oakportal");
    expect(out).toContain('class="auth-card"');
    expect(out).not.toContain("form");
  });

  it("the form size adds the form class for the wider public column", () => {
    const out = renderToStaticMarkup(<AuthCard title="Form" size="form">x</AuthCard>);
    expect(out).toContain("form");
  });

  it("brand null removes the Oakportal mark", () => {
    const out = renderToStaticMarkup(<AuthCard title="Form" brand={null}>x</AuthCard>);
    expect(out).not.toContain("Oakportal");
    expect(out).not.toContain('class="brand"');
  });

  it("a brand node replaces the Oakportal mark", () => {
    // eslint-disable-next-line @next/next/no-img-element
    const out = renderToStaticMarkup(<AuthCard title="Form" brand={<img src="/f/x/logo" alt="Kopi Lane logo" />}>x</AuthCard>);
    expect(out).toContain('alt="Kopi Lane logo"');
    expect(out).not.toContain("Oakportal");
  });
});
