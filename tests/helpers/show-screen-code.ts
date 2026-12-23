import { readFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { build, type Plugin } from "esbuild";
import type { Page } from "puppeteer-core";

// Puts a screen, with the app's own styles, on a page made from a string: no server and no network. action gives the code that stands in for a server action, by
// its file name; instead, the code that stands in for another module, by the end of its path. Returns a way to load the page, which a second time is a refresh: the tab's storage stays.
export async function showScreenCode(page: Page, { code, action, address, instead = {} }: { code: string; action: (name: string) => string; address: string; instead?: Record<string, string> }): Promise<() => Promise<void>> {
  const actions: Plugin = {
    name: "no-server",
    setup(on) {
      on.onResolve({ filter: /\/actions\/[a-z-]+-action$/ }, ({ path }) => ({ path: path.split("/").at(-1)!, namespace: "action" }));
      on.onLoad({ filter: /.*/, namespace: "action" }, ({ path }) => ({ contents: action(path) }));
      for (const [name, contents] of Object.entries(instead)) {
        on.onResolve({ filter: new RegExp("(^|/)" + name + "$") }, () => ({ path: name, namespace: "instead" }));
        on.onLoad({ filter: new RegExp("^" + name + "$"), namespace: "instead" }, () => ({ contents, resolveDir: process.cwd() }));
      }
    },
  };
  const { outputFiles } = await build({
    stdin: { contents: code, resolveDir: process.cwd(), loader: "tsx" },
    bundle: true, write: false, outdir: "out", format: "iife", platform: "browser", jsx: "automatic", plugins: [actions], external: ["*.woff2", "*.png", "*.svg", "/document-fonts/*"],
    alias: { "@": resolve("src") }, define: { "process.env.NODE_ENV": '"production"', "process.env.__NEXT_ROUTER_BASEPATH": '""' }, logLevel: "error",
  });
  const made = (end: string) => outputFiles.find((file) => file.path.endsWith(end))?.text ?? "";
  // An address of its own, answered here, so that links lead somewhere, as do the document fonts; every other request is dropped.
  await page.setRequestInterception(true);
  page.on("request", (request) => {
    const font = /\/document-fonts\/(Liberation|Carlito|Caladea|Gelasio)[A-Za-z-]+\.ttf$/.test(request.url());
    if (request.isNavigationRequest()) void request.respond({ contentType: "text/html", body: "" });
    else if (font) void request.respond({ contentType: "font/ttf", body: readFileSync(resolve("assets/fonts", basename(request.url()))) });
    else void request.abort();
  });
  return async () => {
    await page.goto("http://zz.test" + address);
    await page.setContent('<!doctype html><body><main id="app" class="main"></main></body>');
    await page.addStyleTag({ content: made(".css") });
    await page.addScriptTag({ content: "window.process={env:{}};" + made(".js") });
  };
}
