import { describe, expect, it } from "vitest";
import { functionChildInClient } from "./function-child-in-client";
import { isAppTsx } from "./is-app-tsx";
import { scanRule } from "./scan-rule";

const MENU = 'export const X = () => (<MoreMenu label="More">{() => <a href="/x">Open</a>}</MoreMenu>);';
const run = (code: string) => functionChildInClient("src/x/Thing.tsx", code);

// Bug: the envelope page failed to open in a browser (DocumentFileRow had a MoreMenu and no "use client"), with every test passing.
describe("a function as a child needs a client component", () => {
  it("catches a menu in a file that is not a client component", () => {
    expect(run(MENU)).toHaveLength(1);
    expect(run(MENU)[0].message).toContain("<MoreMenu>");
  });
  it("accepts it in a client component, and other children anywhere", () => {
    expect(run('"use client";\n' + MENU)).toEqual([]);
    expect(run("export const X = () => (<Card>{rows.map((row) => <p key={row}>{row}</p>)}</Card>);")).toEqual([]);
  });
  it("is clean on every file today", () => {
    expect(scanRule(functionChildInClient, ["src"], isAppTsx)).toEqual([]);
  });
});
