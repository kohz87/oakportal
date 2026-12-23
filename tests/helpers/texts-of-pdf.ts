import { openPdf } from "../../scripts/migration/convert-word/open-pdf";

export type TextStart = { page: number; leftMm: number; baseMm: number };

// What stands on each page of a PDF and where, from the list of texts pdf.js makes itself: a second opinion beside the letters the print comparison reads one by one.
// words: the letters and digits of each page, sorted. texts: where each piece of text begins; a program cuts its pieces as it likes. lines: the leftmost of them at each height, which begins one in any program.
export async function textsOfPdf(bytes: Uint8Array): Promise<{ words: string[]; texts: TextStart[]; lines: TextStart[] }> {
  const { doc, close } = await openPdf(bytes);
  try {
    const [words, texts, lines]: [string[], TextStart[], TextStart[]] = [[], [], []];
    for (let page = 1; page <= doc.numPages; page++) {
      const { items } = await (await doc.getPage(page)).getTextContent();
      const own = items.flatMap((item) => ("str" in item && /[A-Za-z0-9]/.test(item.str) ? [{ text: item.str, page, leftMm: ((item.transform[4] as number) * 25.4) / 72, baseMm: ((item.transform[5] as number) * 25.4) / 72 }] : []));
      words.push([...own.map((one) => one.text).join("").replace(/[^A-Za-z0-9]/g, "")].sort().join(""));
      texts.push(...own);
      let base = Infinity;
      for (const one of [...own].sort((a, b) => b.baseMm - a.baseMm || a.leftMm - b.leftMm)) {
        if (base - one.baseMm > 1) lines.push(one);
        else if (one.leftMm < lines.at(-1)!.leftMm) lines[lines.length - 1] = one;
        base = one.baseMm;
      }
    }
    return { words, texts, lines };
  } finally {
    await close();
  }
}
