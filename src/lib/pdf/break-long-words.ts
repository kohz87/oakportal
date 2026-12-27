// Lets the words that are too long for their place go on in the next line when the text is wider than its page: Chrome otherwise prints the whole document smaller to fit the widest thing in it. Text that fits is left as it is.
// Only a word of 20 characters or more breaks: an address of mail or the web, a reference, a name written as one. Never a number, an amount, a date or an ID. In a table it breaks only when its column has no room for it while the
// table is as wide as the page allows. It breaks at a sign (@ . / - _), and inside a piece between two signs only when that is still too wide. When the page stays too wide all the same, everything is put back as it was.
// It is sent to the printing browser as text, so it holds all it needs and uses nothing from outside. The editors draw the same on their sheets by what it gives back: each word that breaks, as a box with a box for each piece in it,
// and the tables it made narrower (read-cuts.ts).
export function breakLongWords(root: HTMLElement): { words: HTMLElement[]; tables: HTMLElement[] } {
  const isTooWide = () => root.scrollWidth > root.clientWidth + 1;
  if (!isTooWide()) return { words: [], tables: [] };
  const paper = root.getBoundingClientRect().left + root.clientWidth + 1;
  const textEnd = paper - parseFloat(getComputedStyle(root).paddingRight);
  const rightOf = (element: Element) => Math.max(...Array.from(element.getClientRects(), (rect) => rect.right));

  // A table in a clause is moved in, but as wide as the whole text: it is made as wide as the room it has.
  const tables = Array.from(root.querySelectorAll<HTMLElement>("table.tpl-table")).filter((table) => ["", "100%"].includes(table.style.width) && rightOf(table) > paper);
  const movedIn = tables.map((table) => ({ table, by: parseFloat(getComputedStyle(table).marginLeft), was: table.getAttribute("style") })).filter(({ by }) => by > 0);
  for (const { table, by } of movedIn) table.style.width = "calc(100% - " + by + "px)";

  const NAMES = /(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?/gi;
  // Digits with no more than the letters of a date, a time or a currency; or letters and digits in one, as an ID has them.
  const isNumber = (word: string) => /\d/.test(word) && !/\p{L}/u.test(word.replace(NAMES, "").replace(/(?<=\d)[TZ](?=\d|\W|$)/g, "").replace(/(?<!\p{L})[A-Z]{1,3}(?=\p{Sc}?\d)|(?<=\d)[A-Z]{1,3}$/gu, ""));
  const isWhole = (word: string) => isNumber(word) || (/\d/.test(word) && /^[^\p{L}\d]*[\p{L}\d]+[^\p{L}\d]*$/u.test(word));

  // Each word in pieces that end with a sign. cut: which of them may break inside.
  type Word = { span: HTMLElement; pieces: HTMLElement[]; cut: boolean[]; width: number; widest: number };
  const wideTables = new Set(Array.from(root.querySelectorAll("table")).filter((table) => rightOf(table) > paper));
  const outerTable = (element: Element) => {
    let outer: HTMLTableElement | null = null;
    for (let table = element.closest("table"); table && root.contains(table); table = table.parentElement?.closest("table") ?? null) outer = table;
    return outer;
  };
  const places = new Map<Element, Word[]>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: { text: Text; place: Element | null; found: { from: number; word: string }[] }[] = [];
  for (let text = walker.nextNode() as Text | null; text; text = walker.nextNode() as Text | null) {
    const found = [...text.data.matchAll(/\S{20,}/g)].map(({ index, 0: word }) => ({ from: index, word })).filter(({ word }) => !isWhole(word));
    const place = found.length > 0 ? outerTable(text.parentElement!) : null;
    if (found.length > 0 && (!place || wideTables.has(place))) texts.push({ text, place, found });
  }
  for (const { text, place, found } of texts) {
    // From the last to the first, so that the places of the others in the text stay right.
    for (const { from, word } of found.reverse()) {
      const old = text.splitText(from);
      old.splitText(word.length);
      const isAddress = /@|:\/\/|^\W*www\./i.test(word);
      const span = document.createElement("span");
      const pieces = word.match(/[^@./\-_]*[@./\-_]+|[^@./\-_]+$/g)!.map((piece) => Object.assign(document.createElement("span"), { textContent: piece }));
      const one: Word = { span, pieces, cut: pieces.map((piece) => isAddress || !isWhole(piece.textContent!)), width: 0, widest: 0 };
      pieces.forEach((piece, at) => span.append(...(at > 0 ? [document.createElement("wbr")] : []), piece));
      old.replaceWith(span);
      const key = place ?? span;
      places.set(key, [...(places.get(key) ?? []), one]);
    }
  }
  // 0: as it was. 1: may break at its signs. 2: may break inside its pieces too.
  const set = ({ span, pieces, cut }: Word, level: 0 | 1 | 2) => {
    for (const sign of span.querySelectorAll("wbr")) sign.style.display = level === 0 ? "none" : "";
    pieces.forEach((piece, at) => void (piece.style.overflowWrap = level === 2 && cut[at] ? "anywhere" : ""));
  };
  const everyWord = [...places.values()].flat();
  // As a word was, in one text with what stood beside it.
  const putBack = (words: readonly Word[]) => {
    const parents = new Set(words.map(({ span }) => span.parentNode!));
    for (const { span } of words) span.replaceWith(span.textContent!);
    for (const parent of parents) parent.normalize();
  };

  for (const word of everyWord) set(word, 0);
  const widthOf = (element: Element) => Math.max(...Array.from(element.getClientRects(), (rect) => rect.width));
  for (const word of everyWord) Object.assign(word, { width: widthOf(word.span), widest: Math.max(...word.pieces.map(widthOf)) });
  const fitted = [...places].filter(([place]) => rightOf(place) > paper);

  for (const [, words] of fitted) for (const word of words) set(word, 2);
  if (isTooWide()) {
    putBack(everyWord);
    for (const { table, was } of movedIn) if (was === null) table.removeAttribute("style"); else table.setAttribute("style", was);
    return { words: [], tables: [] };
  }
  // Now each place gets the widest word it has room for, found by halving, all places at once: words up to that width stay whole.
  const searches = fitted.map(([place, words]) => {
    const widths = [...new Set([0, ...words.flatMap(({ width, widest }) => [width, widest])])].sort((a, b) => b - a);
    return { place, words, widths, low: 0, high: widths.length - 1, end: Math.max(textEnd, rightOf(place) + 0.5) };
  });
  const levelAt = ({ width, widest }: Word, most: number) => (width <= most ? 0 : widest <= most ? 1 : 2);
  const middle = ({ low, high }: { low: number; high: number }) => Math.floor((low + high) / 2);
  for (let open = searches.filter(({ low, high }) => low < high); open.length > 0; open = open.filter(({ low, high }) => low < high)) {
    for (const one of open) for (const word of one.words) set(word, levelAt(word, one.widths[middle(one)]!));
    const fits = open.map(({ place, end }) => rightOf(place) <= end);
    open.forEach((one, at) => Object.assign(one, fits[at] ? { high: middle(one) } : { low: middle(one) + 1 }));
  }
  const broken = new Set<Word>();
  for (const { words, widths, high } of searches) {
    for (const word of words) {
      const level = levelAt(word, widths[high]!);
      set(word, level);
      if (level > 0) broken.add(word);
    }
  }
  putBack(everyWord.filter((word) => !broken.has(word)));
  return { words: [...broken].map(({ span }) => span), tables: movedIn.map(({ table }) => table) };
}
