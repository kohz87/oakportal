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

  it("a form puts its title and subtext beside the logo, in one head row", () => {
    // eslint-disable-next-line @next/next/no-img-element
    const out = renderToStaticMarkup(<AuthCard title="Annual Return" subtitle="Declaration form" size="form" brand={<img className="auth-logo" src="/f/x/logo" alt="Kopi Lane logo" />}>x</AuthCard>);
    expect(out).toMatch(/<div class="auth-head has-sub"><div class="auth-brand"><img[^>]*\/><\/div><div class="auth-head-text"><h1>Annual Return<\/h1><p class="auth-sub">Declaration form<\/p><\/div><\/div>/);
  });

  it("a form with no logo has the head row with only the text", () => {
    const out = renderToStaticMarkup(<AuthCard title="Annual Return" size="form" brand={null}>x</AuthCard>);
    expect(out).toContain('<div class="auth-head"><div class="auth-head-text"><h1>Annual Return</h1></div></div>');
  });

  it("the default Oakportal mark sits in the head row of a form too (the staff preview)", () => {
    const out = renderToStaticMarkup(<AuthCard title="Annual Return" size="form">x</AuthCard>);
    expect(out).toMatch(/<div class="auth-head"><div class="brand">/);
  });

  it("every other size keeps the title straight inside the card, so sign-in is unchanged", () => {
    for (const out of [renderToStaticMarkup(<AuthCard title="Sign in" subtitle="Welcome">x</AuthCard>), renderToStaticMarkup(<AuthCard title="Check" wide>x</AuthCard>)]) {
      expect(out).not.toContain("auth-head");
      expect(out).toContain("<h1>");
    }
  });
});
