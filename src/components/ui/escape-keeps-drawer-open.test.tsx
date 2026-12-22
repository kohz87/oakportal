import { existsSync } from "node:fs";
import { build } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";

// Real React, a real page and real key presses: only there does the order hold in which React closes the menu before the key reaches the
// drawer's own listener. Needs a Chromium binary (OAK_CHROME or the default path); skipped when it is not there. Nothing is fetched.
const hasChrome = existsSync(chromePath());
const PAGE = `
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { PriorityMore } from "./src/components/shell/PriorityMore";
import { Drawer } from "./src/components/ui/Drawer";
import { InfoTip } from "./src/components/ui/InfoTip";
function Screen() {
  const [open, setOpen] = useState(true);
  return (
    <Drawer open={open} onClose={() => setOpen(false)} label="ZZ UX TEST">
      <button>First</button>
      <PriorityMore buttonClass="tab" needed><button role="menuitem">Folded tab</button></PriorityMore>
      <InfoTip label="About ZZ UX TEST">Made-up help</InfoTip>
    </Drawer>
  );
}
createRoot(document.getElementById("root")!).render(<Screen />);
`;

describe.runIf(hasChrome)("Escape inside an open drawer", () => {
  let browser: Browser;
  let page: Page;
  let script = "";
  beforeAll(async () => {
    const [bundle, started] = await Promise.all([
      build({ stdin: { contents: PAGE, loader: "tsx", resolveDir: process.cwd() }, bundle: true, write: false, jsx: "automatic", tsconfig: "tsconfig.json", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"', "process.env": "{}", __dirname: '""' } }),
      chromium.launch({ executablePath: chromePath(), args: ["--no-sandbox"] }),
    ]);
    script = bundle.outputFiles[0]!.text;
    browser = started;
  }, 60_000);
  afterAll(() => browser?.close());
  beforeEach(async () => {
    await page?.close();
    page = await browser.newPage();
    await page.setContent('<!doctype html><div id="root"></div>');
    await page.addScriptTag({ content: script });
    await page.getByRole("dialog").waitFor();
  });
  const drawers = () => page.getByRole("dialog").count();
  // Lets React finish whatever the key started before looking.
  const press = async (key: string) => {
    await page.keyboard.press(key);
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  };

  it("closes the More menu and leaves the drawer open; the next Escape closes the drawer", async () => {
    await page.getByRole("button", { name: "More" }).focus();
    await press("ArrowDown");
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe("Folded tab");
    await press("Escape");
    expect(await page.getByRole("menu").count()).toBe(0);
    expect(await drawers()).toBe(1);
    await press("Escape");
    expect(await drawers()).toBe(0);
  });

  it("hides an info tip, opened by a click or shown by keyboard focus, and leaves the drawer open; the next Escape closes the drawer", async () => {
    const tip = page.getByRole("button", { name: "About ZZ UX TEST" });
    await tip.click();
    expect(await tip.getAttribute("aria-expanded")).toBe("true");
    await press("Escape");
    expect(await tip.getAttribute("aria-expanded")).toBe("false");
    expect(await drawers()).toBe(1);
    await page.getByRole("button", { name: "More" }).focus();
    await press("Tab");
    expect(await tip.evaluate((button) => button.matches(":focus-visible"))).toBe(true);
    await press("Escape");
    expect(await drawers()).toBe(1);
    await press("Escape");
    expect(await drawers()).toBe(0);
  });
});
