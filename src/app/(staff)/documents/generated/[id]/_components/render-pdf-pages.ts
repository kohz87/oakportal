// Lays out one placeholder per page of a PDF inside host and draws a page only while it is near the screen, so a long
// document never holds more than a few canvases. pdf.js is loaded here, in the browser, only when a preview opens.
// Aborting the signal stops drawing, frees every canvas and the document, and empties host.
const MAX_CANVAS_PIXELS = 4_000_000;
const NEAR = "900px 0px";

export async function renderPdfPages(src: string, host: HTMLElement, signal: AbortSignal): Promise<number> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();
  const response = await fetch(src, { credentials: "same-origin", signal });
  if (!response.ok) throw new Error("The PDF could not be downloaded.");
  const data = new Uint8Array(await response.arrayBuffer());
  const task = pdfjs.getDocument({ data });
  const pdf = await task.promise;
  if (signal.aborted) {
    void task.destroy();
    return 0;
  }
  // Fits the host width (at most 900px) so nothing scrolls sideways on a phone.
  const width = Math.min(host.clientWidth || 760, 900);
  const wanted = Math.min(window.devicePixelRatio || 1, 2);
  const wrappers: HTMLElement[] = [];
  const drawn = new Map<number, { canvas: HTMLCanvasElement; cancel: () => void }>();
  const drawing = new Set<number>();

  async function draw(index: number) {
    if (drawn.has(index) || drawing.has(index)) return;
    drawing.add(index);
    try {
      const page = await pdf.getPage(index + 1);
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
      if (!context || signal.aborted || !drawing.has(index)) return;
      const job = page.render({ canvasContext: context, canvas, viewport });
      drawn.set(index, { canvas, cancel: () => job.cancel() });
      await job.promise;
      if (drawn.get(index)?.canvas === canvas) wrappers[index]?.appendChild(canvas);
      page.cleanup();
    } catch {
      // A cancelled render (the page scrolled far away) is normal; a real failure leaves the placeholder empty.
    } finally {
      drawing.delete(index);
    }
  }

  function release(index: number) {
    drawing.delete(index);
    const item = drawn.get(index);
    if (!item) return;
    item.cancel();
    item.canvas.remove();
    item.canvas.width = 0;
    item.canvas.height = 0;
    drawn.delete(index);
  }

  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    const base = page.getViewport({ scale: 1 });
    const wrapper = document.createElement("div");
    wrapper.className = "pdf";
    wrapper.style.padding = "0";
    wrapper.style.aspectRatio = base.width + " / " + base.height;
    wrapper.setAttribute("aria-label", "Page " + number);
    host.appendChild(wrapper);
    wrappers.push(wrapper);
  }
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
  wrappers.forEach((wrapper) => observer.observe(wrapper));
  signal.addEventListener("abort", () => {
    observer.disconnect();
    [...drawn.keys()].forEach(release);
    host.replaceChildren();
    void task.destroy();
  });
  return pdf.numPages;
}
