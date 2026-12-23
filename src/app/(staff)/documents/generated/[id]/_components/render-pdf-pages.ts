// Lays out one placeholder per page of a PDF inside host and draws a page only while it is near the screen, so a long
// document never holds more than a few canvases. pdf.js is loaded here, in the browser, only when a preview opens.
// onDrawn: a page is on the screen. Aborting the signal stops drawing, frees every canvas and the document, and empties host.
const MAX_CANVAS_PIXELS = 4_000_000;
const NEAR = "900px 0px";

export async function renderPdfPages(
  src: string,
  host: HTMLElement,
  signal: AbortSignal,
  onError?: () => void,
  onDrawn?: () => void,
): Promise<number> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();
  const response = await fetch(src, { credentials: "same-origin", signal });
  if (!response.ok) throw new Error("The PDF could not be downloaded.");
  const data = new Uint8Array(await response.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  const pdf = await task.promise;
  // Fits the host width (at most 900px) so nothing scrolls sideways on a phone.
  const width = Math.min(host.clientWidth || 760, 900);
  const wanted = Math.min(window.devicePixelRatio || 1, 2);
  const wrappers: HTMLElement[] = [];
  // live: a page whose canvas is being drawn or is drawn. gens: bumped whenever a page starts or stops being wanted, so a
  // draw that finished after its page left (or re-entered) the screen knows it is stale and does nothing.
  const live = new Map<number, { canvas: HTMLCanvasElement; cancel: () => void }>();
  const gens: number[] = [];
  const drawing = new Set<number>();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const index = wrappers.indexOf(entry.target as HTMLElement);
        if (entry.isIntersecting) void draw(index);
        else release(index);
      }
    },
    { rootMargin: NEAR },
  );

  function release(index: number) {
    gens[index] = (gens[index] ?? 0) + 1;
    drawing.delete(index);
    const item = live.get(index);
    if (!item) return;
    item.cancel();
    item.canvas.remove();
    item.canvas.width = 0;
    item.canvas.height = 0;
    live.delete(index);
  }

  // Registered as soon as the document is open, so leaving the page at any later point frees the worker and every canvas.
  function cleanup() {
    observer.disconnect();
    [...live.keys()].forEach(release);
    host.replaceChildren();
    void task.destroy();
  }
  signal.addEventListener("abort", cleanup, { once: true });
  if (signal.aborted) {
    cleanup();
    return 0;
  }

  async function draw(index: number) {
    if (live.has(index) || drawing.has(index)) return;
    const gen = (gens[index] = (gens[index] ?? 0) + 1);
    drawing.add(index);
    try {
      const page = await pdf.getPage(index + 1);
      if (signal.aborted || gens[index] !== gen) return;
      const base = page.getViewport({ scale: 1 });
      const cssScale = width / base.width;
      // Sharp on a dense screen, but one canvas never passes the pixel budget.
      const dpr = Math.max(1, Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (width * base.height * cssScale))));
      const viewport = page.getViewport({ scale: cssScale * dpr });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.cssText = "display:block;width:100%;height:auto";
      canvas.setAttribute("aria-label", "Page " + (index + 1));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No canvas");
      const job = page.render({ canvasContext: context, canvas, viewport });
      live.set(index, { canvas, cancel: () => job.cancel() });
      await job.promise;
      if (signal.aborted || gens[index] !== gen) return;
      wrappers[index]?.appendChild(canvas);
      onDrawn?.();
      page.cleanup();
    } catch {
      // A render cancelled because its page scrolled away is normal; anything else is a real failure.
      if (signal.aborted || gens[index] !== gen) return;
      live.get(index)?.canvas.remove();
      live.delete(index);
      onError?.();
    } finally {
      if (gens[index] === gen) drawing.delete(index);
    }
  }

  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    if (signal.aborted) return 0;
    const base = page.getViewport({ scale: 1 });
    const wrapper = document.createElement("div");
    wrapper.className = "pdf";
    wrapper.style.padding = "0";
    wrapper.style.aspectRatio = base.width + " / " + base.height;
    wrapper.setAttribute("aria-label", "Page " + number);
    host.appendChild(wrapper);
    wrappers.push(wrapper);
  }
  wrappers.forEach((wrapper) => observer.observe(wrapper));
  return pdf.numPages;
}
