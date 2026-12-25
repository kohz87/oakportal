import { existsSync } from "node:fs";
import puppeteer, { type Browser, type Page } from "puppeteer-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { chromePath } from "@/lib/pdf/chrome-path";
import { showScreenCode } from "./helpers/show-screen-code";

// The three ways a staff form saves: the form's own action (the real owner form), useKeptForm, and useKeptForm around a select the page keeps in its state.
// The stand-in for the server keeps what it is sent; the page then draws the form again with it, together with the answer or a moment later.
const CODE = `
  import "@/styles/index.css";
  import { useState, startTransition } from "react";
  import { createRoot } from "react-dom/client";
  import { Field, SelectInput } from "@/components/ui";
  import { ToastProvider } from "@/components/ui/Toast";
  import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
  import { DeadlineOwnerForm } from "@/app/(staff)/deadlines/_components/DeadlineOwnerForm";
  const OPTIONS = [{ value: "", label: "Unassigned" }, { value: "mei", label: "ZZ Mei" }, { value: "dan", label: "ZZ Dan" }, { value: "arj", label: "ZZ Arjun" }];
  function Kept({ stored }) {
    const { formProps, blocked } = useKeptForm(async (_, data) => window.save(data), null);
    return <form {...formProps}><Field label="Owner"><SelectInput name="owner" options={OPTIONS} defaultValue={stored} /></Field><button type="submit" disabled={blocked}>Save</button></form>;
  }
  function Held({ stored }) {
    const [owner, setOwner] = useState(stored);
    const { formProps, blocked } = useKeptForm(async (_, data) => window.save(data), null);
    return <form {...formProps}><Field label="Owner"><SelectInput name="owner" options={OPTIONS} value={owner} onChange={(event) => setOwner(event.target.value)} /></Field><button type="submit" disabled={blocked}>Save</button></form>;
  }
  function Screen({ kind, late }) {
    const [stored, setStored] = useState("");
    window.store = setStored;
    window.save = async (data) => {
      const owner = data.get("owner");
      window.sent = [...window.sent, owner];
      const draw = () => startTransition(() => setStored(owner));
      if (late) setTimeout(draw, 60); else draw();
      return { ok: true };
    };
    return kind === "owner" ? <DeadlineOwnerForm deadlineId="d1" ownerUserId={stored || null} options={OPTIONS} /> : kind === "kept" ? <Kept stored={stored} /> : <Held stored={stored} />;
  }
  window.sent = [];
  window.show = (kind, late) => createRoot(document.getElementById("app")).render(<ToastProvider><Screen kind={kind} late={late} /></ToastProvider>);
`;
const OWNER_ACTION = "export const assignDeadlineOwnerAction = (_, data) => window.save(data);";

describe.skipIf(!existsSync(chromePath()))("A select after a save, in Chrome", () => {
  let browser: Browser;
  let page: Page;
  let load: () => Promise<void>;
  beforeAll(async () => {
    browser = await puppeteer.launch({ executablePath: chromePath(), headless: true, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    page = await browser.newPage();
    load = await showScreenCode(page, { code: CODE, action: () => OWNER_ACTION, address: "/" });
  }, 60_000);
  afterAll(() => browser?.close());

  const show = async (kind: string, late: boolean) => {
    await load();
    await page.evaluate((one, then) => (window as unknown as { show(kind: string, late: boolean): void }).show(one, then), kind, late);
    await page.waitForSelector("button[type=submit]:not([disabled])");
  };
  const shown = () => page.$eval("select", (select) => (select as HTMLSelectElement).value);
  const settle = () => page.evaluate(() => new Promise((done) => setTimeout(done, 150)));
  const save = async () => {
    await page.click("button[type=submit]");
    await settle();
  };
  const sent = () => page.evaluate(() => (window as unknown as { sent: string[] }).sent);

  it.each([["owner", false], ["owner", true], ["kept", false], ["kept", true], ["held", false], ["held", true]])("the %s form (the page follows later: %s) shows what was saved, and a second save sends the same", async (kind, late) => {
    await show(kind, late);
    await page.select("select", "dan");
    await save();
    expect(await shown()).toBe("dan");
    await save();
    expect(await shown()).toBe("dan");
    await page.select("select", "arj");
    await save();
    await save();
    expect(await shown()).toBe("arj");
    expect(await sent()).toEqual(["dan", "dan", "arj", "arj"]);
  }, 30_000);

  it("a choice not saved yet stays when the page is drawn again with somebody else's save; an untouched box follows it", async () => {
    await show("kept", false);
    await page.evaluate(() => (window as unknown as { store(value: string): void }).store("mei"));
    await settle();
    expect(await shown()).toBe("mei");
    await page.select("select", "dan");
    await page.evaluate(() => (window as unknown as { store(value: string): void }).store("arj"));
    await settle();
    expect(await shown()).toBe("dan");
  }, 30_000);
});
