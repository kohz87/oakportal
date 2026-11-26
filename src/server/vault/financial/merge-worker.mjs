// Runs one merge off the main thread, so a file that needs too much memory or time stops only this worker.
// Plain JavaScript on purpose: Next does not bundle worker files, and this one needs only pdf-lib.
import { parentPort, workerData } from "node:worker_threads";
import { PDFDocument } from "pdf-lib";

async function mergeInWorker(job) {
  const fail = (message, field) => parentPort.postMessage({ ok: false, message, field: field ?? "Remove this file to merge." });
  const merged = await PDFDocument.create();
  for (const item of job.items) {
    if (item.kind === "PDF") {
      let source;
      let sourcePages;
      try {
        source = await PDFDocument.load(item.bytes);
        // A damaged file may load and only fail when its pages are read.
        sourcePages = source.getPageCount();
      } catch {
        return fail(item.name + " could not be read as a PDF. A password-protected PDF cannot be merged.", "Could not read this PDF.");
      }
      if (merged.getPageCount() + sourcePages > job.maxPages) {
        return fail("The merged document can have at most " + job.maxPages + " pages. Upload the files separately.", "Too many pages.");
      }
      const pages = await merged.copyPages(source, source.getPageIndices());
      for (const page of pages) merged.addPage(page);
    } else {
      let image;
      try {
        image = item.kind === "PNG" ? await merged.embedPng(item.bytes) : await merged.embedJpg(item.bytes);
      } catch {
        return fail(item.name + " could not be read as an image.", "Could not read this image.");
      }
      if (merged.getPageCount() + 1 > job.maxPages) {
        return fail("The merged document can have at most " + job.maxPages + " pages. Upload the files separately.", "Too many pages.");
      }
      const page = merged.addPage([595.28, 841.89]);
      page.drawImage(image, { x: item.placed.x, y: item.placed.y, width: item.placed.width, height: item.placed.height });
    }
  }
  const bytes = await merged.save();
  parentPort.postMessage({ ok: true, bytes }, [bytes.buffer]);
}

mergeInWorker(workerData).catch(() => parentPort.postMessage({ ok: false, message: "The files could not be merged.", field: "Could not merge." }));
