import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// The words of a PDF the signed-in person may open, by its address, in one line.
export async function pdfText(page, url) {
  const reply = await page.request.get(url);
  if (!reply.ok()) throw new Error("The PDF did not open: " + reply.status());
  const task = getDocument({ data: new Uint8Array(await reply.body()), verbosity: 0 });
  const pdf = await task.promise;
  const parts = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    parts.push(items.map((item) => item.str).join(" "));
  }
  await task.destroy();
  return parts.join(" ").replace(/\s+/g, " ");
}
