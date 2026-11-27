// Draws every page of a PDF into canvases inside host. pdf.js is loaded here, in the browser, only when a preview opens.
export async function renderPdfPages(src: string, host: HTMLElement): Promise<number> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();
  const response = await fetch(src, { credentials: "same-origin" });
  if (!response.ok) throw new Error("The PDF could not be downloaded.");
  const data = new Uint8Array(await response.arrayBuffer());
  const pdf = await pdfjs.getDocument({ data }).promise;
  // Fits the host width (at most 900px) so nothing scrolls sideways on a phone; drawn at device resolution to stay sharp.
  const width = Math.min(host.clientWidth || 760, 900);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: (width / base.width) * dpr });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "auto";
    canvas.setAttribute("aria-label", "Page " + number);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is not available.");
    const wrapper = document.createElement("div");
    wrapper.className = "pdf";
    wrapper.style.padding = "0";
    wrapper.appendChild(canvas);
    host.appendChild(wrapper);
    await page.render({ canvasContext: context, canvas, viewport }).promise;
  }
  return pdf.numPages;
}

