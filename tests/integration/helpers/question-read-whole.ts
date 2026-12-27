import type { Page } from "puppeteer-core";

// What is wrong with how the questions "Same person?" are shown, as a person sees them: text that is cut by its own box or one around it, a button beside the text instead of under it, or a page that scrolls sideways. Empty when all is well.
export function questionReadWhole(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const boxes = [...document.querySelectorAll<HTMLElement>(".same-person.boxed")].filter((box) => box.offsetParent !== null);
    const wrong = boxes.length === 0 ? ["no question"] : [];
    for (const box of boxes) {
      const text = box.querySelector<HTMLElement>(".a")!;
      const range = document.createRange();
      range.selectNodeContents(text);
      const [seen, button] = [range.getBoundingClientRect(), box.querySelector("button, a")?.getBoundingClientRect()];
      if (!text.innerText.includes("Same person?")) wrong.push("no words");
      for (const one of [text, ...text.querySelectorAll<HTMLElement>("*")]) if (one.scrollHeight > one.clientHeight + 1 && getComputedStyle(one).overflowY !== "visible") wrong.push("cut: " + one.innerText);
      for (let around: HTMLElement | null = box; around && around !== document.body; around = around.parentElement) {
        const edge = around.getBoundingClientRect();
        if (getComputedStyle(around).overflowX !== "visible" && (seen.left < edge.left - 1 || seen.right > edge.right + 1)) wrong.push("runs out of " + around.className);
      }
      if (seen.right > innerWidth + 1) wrong.push("runs off the page");
      if (button && button.top < seen.bottom - 1) wrong.push("button beside the text");
    }
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth) wrong.push("sideways");
    return wrong;
  });
}
