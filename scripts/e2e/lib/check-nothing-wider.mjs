import { check } from "./check.mjs";

const WIDTHS = [1000, 1100, 1200, 1440];

// At the widths of small and ordinary desktops nothing on the page is wider than its box: no box scrolls sideways, and nothing inside a card
// reaches past the card's edge. Leaves the window as it was.
export async function checkNothingWider(page, what) {
  const before = page.viewportSize();
  try {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(400);
      const wide = await page.evaluate(() => {
        const name = (el) => el.tagName.toLowerCase() + "." + String(el.getAttribute("class") ?? "").replaceAll(" ", ".");
        const found = [];
        if (document.documentElement.scrollWidth > document.documentElement.clientWidth) found.push("the page");
        for (const el of document.querySelectorAll("main *")) {
          if (/auto|scroll/.test(getComputedStyle(el).overflowX) && el.scrollWidth > el.clientWidth + 1) found.push(name(el) + " scrolls");
          const card = el.parentElement?.closest(".card");
          const box = el.getBoundingClientRect();
          if (card && box.width > 1 && box.right > card.getBoundingClientRect().right + 1) found.push(name(el) + " runs over its card");
        }
        return found.slice(0, 5);
      });
      check(wide.length === 0, what + " at " + width + " px: nothing is wider than its box, but " + wide.join(", "));
    }
  } finally {
    await page.setViewportSize(before);
  }
}
