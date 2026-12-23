import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CALENDAR_HEIGHT } from "@/components/ui/calendar-constants";

describe("calendar styles", () => {
  it("uses tokens only in calendar.css (no hex colour)", () => {
    const calendar = readFileSync(join(__dirname, "calendar.css"), "utf8");
    expect(calendar).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });
  it("imports calendar.css after controls.css and before touch.css, and touch.css stays last", () => {
    const index = readFileSync(join(__dirname, "index.css"), "utf8");
    const controls = index.indexOf('@import "./controls.css";');
    const calendar = index.indexOf('@import "./calendar.css";');
    const touch = index.indexOf('@import "./touch.css";');
    expect(calendar).toBeGreaterThan(controls);
    expect(calendar).toBeLessThan(touch);
    expect(index.trimEnd().endsWith('@import "./touch.css";')).toBe(true);
  });
  it("makes every calendar button 44px on a touch screen", () => {
    const touch = readFileSync(join(__dirname, "touch.css"), "utf8");
    const rules = [...touch.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
    const sized = rules.some(
      (rule) =>
        rule[1].includes(".cal-day") &&
        rule[1].includes(".cal-step") &&
        rule[1].includes(".cal-today") &&
        /min-width:\s*44px/.test(rule[2]) &&
        /min-height:\s*44px/.test(rule[2]),
    );
    expect(sized).toBe(true);
  });
  it("gives the popover the phone width and the layer above dialogs", () => {
    const calendar = readFileSync(join(__dirname, "calendar.css"), "utf8");
    expect(calendar).toMatch(/\.cal-pop\s*\{[^}]*width:\s*min\(332px,\s*calc\(100vw - 32px\)\)/);
    expect(calendar).toMatch(/\.cal-pop\s*\{[^}]*z-index:\s*80/);
  });
  it("no longer carries the hidden native date control's style", () => {
    const controls = readFileSync(join(__dirname, "controls.css"), "utf8");
    expect(controls).not.toContain("date-input-native");
  });
  it("does not paint the hover background over the picked day (its text would vanish)", () => {
    const calendar = readFileSync(join(__dirname, "calendar.css"), "utf8");
    const hover = /\.cal-day:hover[^{]*\{/.exec(calendar)?.[0] ?? "";
    expect(hover).toContain(":not([aria-pressed=true])");
  });
  it("makes room for the whole calendar on a touch screen (44px buttons), so it need not scroll inside", () => {
    const calendar = readFileSync(join(__dirname, "calendar.css"), "utf8");
    const padding = Number(/\.cal-pop\{[^}]*padding:(\d+)px/.exec(calendar)?.[1]);
    const gap = Number(/\.cal\{[^}]*gap:(\d+)px/.exec(calendar)?.[1]);
    const weekdays = 12 * 1.5 + 8; // 12px text at the page's 1.5 line height, 4px padding top and bottom
    const touch = 44 + weekdays + 6 * 44 + 44; // header, weekday row, six weeks, Today
    expect(2 * padding + 3 * gap + touch).toBeLessThanOrEqual(CALENDAR_HEIGHT);
  });
  it("lets the narrow-phone override cover every screen where seven 44px days no longer fit", () => {
    const touch = readFileSync(join(__dirname, "touch.css"), "utf8");
    // 7 x 44 = 308, plus the calendar's 24px padding and 16px each side of the screen = 364.
    expect(touch).toMatch(/max-width:363px\)\s*\{\s*\.cal-day\{min-width:0\}/);
  });
  it("fits seven 44px day columns inside the popover at 390px and 820px, with no inner horizontal scroll", () => {
    const calendar = readFileSync(join(__dirname, "calendar.css"), "utf8");
    const popWidth = Number(/\.cal-pop\{[^}]*width:min\((\d+)px/.exec(calendar)?.[1]);
    const padding = Number(/\.cal-pop\{[^}]*padding:(\d+)px/.exec(calendar)?.[1]);
    for (const screen of [390, 820]) {
      const width = Math.min(popWidth, screen - 32);
      expect(width - 2 * padding).toBeGreaterThanOrEqual(7 * 44);
    }
    expect(calendar).toMatch(/\.cal-pop\{[^}]*overflow-y:auto/);
    expect(calendar).not.toMatch(/\.cal-pop\{[^}]*overflow-x:(auto|scroll)/);
  });
  it("gives the picker's days a 44px minimum height on every touch screen, outranking the 38px mouse height", () => {
    const touch = readFileSync(join(__dirname, "touch.css"), "utf8");
    expect(touch).toMatch(/@media \(pointer: coarse\) \{[^@]*\.cal-pop \.cal-day\{min-height:44px;min-width:0\}/);
  });
});

describe("the Today button in the date box", () => {
  const controls = readFileSync(join(__dirname, "controls.css"), "utf8");
  const touch = readFileSync(join(__dirname, "touch.css"), "utf8");
  const px = (sheet: string, pattern: RegExp) => Number(pattern.exec(sheet)?.[1]);
  it("shows the button and makes room for it at the same box width, for short and long dates", () => {
    expect(px(controls, /\.date-input\{--today-from:(\d+)px/)).toBe(px(controls, /@container\(width>(\d+)px\)\{\.date-input-side/));
    expect(px(controls, /\.long-date\{--today-from:(\d+)px/)).toBe(px(controls, /@container\(width<=(\d+)px\)\{\.long-date/));
  });
  it("keeps what is typed clear of the button (53px wide), with a mouse and on touch", () => {
    for (const sheet of [controls, touch]) {
      const room = px(sheet, /has-today>\.input\{padding-right:clamp\([^{}]*?\*999,(\d+)px\)/);
      const right = px(sheet, /\.date-input-side>\.date-input-today\{[^}]*right:(\d+)px/);
      expect(room).toBeGreaterThanOrEqual(right + 53);
    }
  });
});

describe("calendar and company page sizing", () => {
  const read = (name: string) => readFileSync(join(__dirname, name), "utf8");
  it("makes the picker's day cells square 38px buttons that outrank the deadline calendar's tall .cal-day", () => {
    expect(read("calendar.css")).toMatch(/\.cal-pop \.cal-day\{[^}]*width:38px;height:38px;min-height:0;padding:0/);
  });
  it("lets Compliance span both rows of the wide edit grid", () => {
    expect(read("companies.css")).toMatch(/\.co-edit-grid>\.co-edit-compliance\{grid-column:3;grid-row:1 \/ span 2\}/);
  });
  it("gives the narrow Tasks columns a minimum width", () => {
    const css = read("companies.css");
    expect(css).toContain(".t td[data-col=pipelineName]{min-width:13rem}");
    expect(css).toContain(".t td[data-col=ownerName]{min-width:8rem}");
  });
});
