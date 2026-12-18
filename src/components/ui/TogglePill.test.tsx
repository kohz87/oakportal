import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { findElements } from "../../../tests/helpers/find-elements";
import { TogglePill } from "./TogglePill";

const html = (props: Partial<Parameters<typeof TogglePill>[0]> = {}) =>
  renderToStaticMarkup(<TogglePill checked={false} onChange={() => {}} label="Update the contact" {...props} />);

describe("TogglePill", () => {
  it("renders a real checkbox drawn as a switch, checked or not", () => {
    expect(html({ checked: true })).toMatch(/<input type="checkbox" role="switch"[^>]*checked=""/);
    expect(html({ checked: false })).not.toContain('checked=""');
  });

  it("is a label around the checkbox, so there is no button that could submit a form", () => {
    expect(html({ checked: true })).toMatch(/^<label class="tpill">/);
    expect(html({ checked: true })).not.toContain("<button");
  });

  it("renders disabled when disabled", () => {
    expect(html({ disabled: true })).toMatch(/<input[^>]*disabled=""/);
    expect(html({ disabled: false })).not.toMatch(/disabled=""/);
  });

  it("names the switch by the label only and references the description", () => {
    const out = html({ label: "Save to Contacts", description: "Also adds the email." });
    const labelId = /aria-labelledby="([^"]+)"/.exec(out)?.[1];
    const descId = /aria-describedby="([^"]+)"/.exec(out)?.[1];
    expect(labelId).toBeTruthy();
    expect(descId).toBeTruthy();
    expect(out).toMatch(new RegExp('<span class="tpill-label" id="' + labelId + '">Save to Contacts</span>'));
    expect(out).toMatch(new RegExp('<span class="mut" id="' + descId + '">Also adds the email.</span>'));
  });

  it("has no description reference without a description", () => {
    expect(html()).not.toContain("aria-describedby");
  });

  it("posts itself under its name and value, with no hidden input", () => {
    expect(html({ name: "grants", value: "tasks:READ" })).toMatch(/<input type="checkbox"[^>]*name="grants" value="tasks:READ"/);
    expect(html({ name: "secure" })).not.toContain("value=");
    expect(html({ name: "secure" })).not.toContain('type="hidden"');
  });

  it("holds its own state from defaultChecked when not controlled", () => {
    expect(html({ checked: undefined, onChange: undefined, defaultChecked: true })).toContain('checked=""');
    expect(html({ checked: undefined, onChange: undefined })).not.toContain('checked=""');
  });

  it("can keep the label for screen readers only, or take another name", () => {
    expect(html({ hideLabel: true })).toMatch(/class="tpill bare".*class="tpill-label sr-only"/);
    const named = html({ "aria-label": "Always CC zz@example.com" });
    expect(named).toContain('aria-label="Always CC zz@example.com"');
    expect(named).not.toContain("aria-labelledby");
  });

  it("toggles on Enter and reports the new state", () => {
    const onChange = vi.fn();
    let tree: ReactNode = null;
    function Probe() {
      tree = TogglePill({ label: "Active", checked: false, onChange });
      return null;
    }
    renderToStaticMarkup(<Probe />);
    const [input] = findElements(tree, (element) => element.type === "input");
    const props = input.props as { onKeyDown: (event: unknown) => void; onChange: (event: unknown) => void };
    const click = vi.fn();
    const preventDefault = vi.fn();
    props.onKeyDown({ key: "a", preventDefault, currentTarget: { click } });
    expect(click).not.toHaveBeenCalled();
    props.onKeyDown({ key: "Enter", preventDefault, currentTarget: { click } });
    expect(click).toHaveBeenCalledTimes(1);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    props.onChange({ target: { checked: true } });
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("keeps its own label size and ink inside a row whose spans are muted, and shows hover on a checked track", () => {
    const controls = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");
    expect(controls).toContain(".tpill .tpill-text>.tpill-label{font-size:14px;color:var(--ink)}");
    expect(controls).toContain(".tpill:hover input:not(:disabled)+.tpill-track{box-shadow:0 0 0 3px var(--soft)}");
  });

  it("has its CSS in controls.css and the 44px tap area in touch.css", () => {
    const controls = readFileSync(join(process.cwd(), "src/styles/controls.css"), "utf8");
    const touch = readFileSync(join(process.cwd(), "src/styles/touch.css"), "utf8");
    expect(controls).toMatch(/\.tpill\s*\{/);
    expect(controls).toMatch(/\.tpill-knob/);
    expect(controls).toContain(".tpill input.tpill-input{");
    expect(controls).toContain(".tpill input:focus-visible+.tpill-track{");
    expect(touch).toMatch(/\.tpill/);
  });
});
