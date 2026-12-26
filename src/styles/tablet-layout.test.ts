import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const css = (name: string) => readFileSync(join(__dirname, name), "utf8");
const repo = (path: string) => readFileSync(join(__dirname, "..", "..", path), "utf8");

// The shared breakpoints (PLAN.md section 0). Every copy in the sheets must match these strings exactly.
const PHONE = "(max-width:767.98px),(max-width:900px) and (max-height:560px)";
const WIDE = "(min-width:768px) and (min-height:561px),(min-width:901px)";
const COMPACT = "(min-width:768px) and (max-width:1279.98px) and (min-height:561px)";
const ROOMY = "(min-width:768px) and (min-height:601px),(min-width:1101px)";
const FOLD = "(min-width:768px) and (max-width:1099.98px) and (min-height:601px)";
const TWOCOL = "(min-width:960px) and (max-width:1279.98px) and (min-height:561px)";
const LISTCOL = "(min-width:960px) and (min-height:561px)";
const GUTTER = "(min-width:1280px),(min-width:901px) and (max-height:560px)";
const ASK_SCORE_TABLET = "(max-width:900px),(min-width:768px) and (max-width:1279.98px) and (min-height:561px)";
const HERO_STACK = "(max-width:959.98px),(max-width:1100px) and (max-height:560px)";

const NAMED: Record<string, string> = { PHONE, WIDE, COMPACT, ROOMY, FOLD, TWOCOL, LISTCOL };

// Does one comma-separated part of a query hold at this window size? Every condition in the part must hold.
function partHolds(part: string, width: number, height: number): boolean {
  const conditions = [...part.matchAll(/\((min|max)-(width|height):\s*([\d.]+)px\)/g)];
  return conditions.every(([, bound, axis, value]) => {
    const size = axis === "width" ? width : height;
    const limit = Number(value);
    return bound === "min" ? size >= limit : size <= limit;
  });
}

function matches(query: string, width: number, height: number): boolean {
  return query.split(",").some((part) => partHolds(part, width, height));
}

interface MediaBlock {
  condition: string;
  start: number;
  end: number;
  body: string;
}

// Every @media block in the sheet, nested ones too, with its condition (whitespace removed) and body.
function mediaBlocks(sheet: string): MediaBlock[] {
  const found: MediaBlock[] = [];
  let at = sheet.indexOf("@media");
  while (at !== -1) {
    const open = sheet.indexOf("{", at);
    let depth = 0;
    let close = open;
    for (; close < sheet.length; close++) {
      if (sheet[close] === "{") depth++;
      else if (sheet[close] === "}" && --depth === 0) break;
    }
    found.push({
      condition: sheet.slice(at + "@media".length, open).replace(/\s/g, ""),
      start: at,
      end: close + 1,
      body: sheet.slice(open + 1, close),
    });
    at = sheet.indexOf("@media", open + 1);
  }
  return found;
}

// The joined bodies of every block whose condition is the query.
function blocks(sheet: string, query: string): string {
  const want = query.replace(/\s/g, "");
  return mediaBlocks(sheet)
    .filter((block) => block.condition === want)
    .map((block) => block.body)
    .join("\n");
}

// The sheet with every @media block removed, to check rules that must hold at every width.
function outsideMedia(sheet: string): string {
  let kept = "";
  let from = 0;
  for (const block of mediaBlocks(sheet)) {
    if (block.start < from) continue;
    kept += sheet.slice(from, block.start);
    from = block.end;
  }
  return kept + sheet.slice(from);
}

describe("tablet breakpoints", () => {
  // Phones (767 and below, and landscape phones) get the dock and cards. Every other width gets the rail and real tables.
  const sizes: [number, number][] = [
    [390, 844],
    [767, 1024],
    [768, 1024],
    [820, 1180],
    [844, 390],
    [932, 430],
    [1024, 768],
    [1100, 800],
    [1180, 820],
    [1280, 800],
    [1440, 1000],
  ];
  it.each(sizes)("at %i x %i exactly one of PHONE and WIDE matches", (width, height) => {
    expect(matches(PHONE, width, height)).not.toBe(matches(WIDE, width, height));
  });

  it.each([
    [390, 844, ["PHONE"], ["WIDE"]],
    [767, 1024, ["PHONE"], ["WIDE"]],
    [844, 390, ["PHONE"], ["WIDE", "COMPACT"]],
    [932, 430, ["WIDE"], ["COMPACT", "PHONE"]],
    [768, 1024, ["WIDE", "COMPACT", "FOLD", "ROOMY"], ["TWOCOL", "LISTCOL"]],
    [820, 1180, ["WIDE", "COMPACT", "FOLD", "ROOMY"], ["TWOCOL", "LISTCOL"]],
    [959, 768, ["COMPACT", "FOLD"], ["TWOCOL"]],
    [960, 768, ["TWOCOL", "LISTCOL"], []],
    [1024, 768, ["WIDE", "COMPACT", "TWOCOL", "FOLD", "ROOMY"], []],
    [1100, 800, ["ROOMY", "TWOCOL"], ["FOLD"]],
    [1180, 820, ["WIDE", "COMPACT", "ROOMY", "TWOCOL", "LISTCOL"], ["PHONE", "FOLD"]],
    [1280, 800, ["ROOMY", "LISTCOL"], ["COMPACT", "FOLD", "TWOCOL"]],
  ] as [number, number, string[], string[]][])("at %i x %i: %j on, %j off", (width, height, on, off) => {
    for (const name of on) expect(matches(NAMED[name], width, height), name).toBe(true);
    for (const name of off) expect(matches(NAMED[name], width, height), name).toBe(false);
  });

  it("uses the same strings in every sheet that copies them", () => {
    expect(repo("src/components/shell/scroll-pop-into-room.ts")).toContain(PHONE);
  });
});

describe("rail from 768px", () => {
  it("turns the side rail into the bottom dock only on phones, and keeps a compact rail from 768px", () => {
    const nav = css("nav.css");
    expect(blocks(nav, PHONE)).toContain(".side{top:auto;bottom:0");
    expect(blocks(nav, "(max-width:900px)")).not.toContain(".side{");
    const compact = blocks(nav, COMPACT);
    expect(compact).toContain("--rail-edge:80px");
    // Touch: the 72px rail, less its 5px side padding, leaves each entry at least 44px wide.
    const rail = /\.side\{[^}]*width:(\d+)px;padding:\d+px (\d+)px\}/.exec(compact);
    expect(Number(rail?.[1]) - 2 * Number(rail?.[2])).toBeGreaterThanOrEqual(44);
    expect(compact).toContain("width:72px");
    expect(compact).toContain("padding-left:92px");
    expect(blocks(nav, WIDE)).toContain("--dock-h:0px");
  });
});

describe("tables from 768px", () => {
  it("draws tables as tables from 768px and as cards only on phones", () => {
    const data = css("data.css");
    expect(blocks(data, PHONE)).toContain("table.t thead{display:block}");
    expect(blocks(data, PHONE)).toContain("table.t td::before{content:attr(data-l)");
    // A row without a tick box (a draft of Generate documents) has no lone "Select" either.
    expect(blocks(data, PHONE)).toContain('table.t td[data-l="Select"]:empty{display:none}');
    expect(blocks(data, "(max-width:900px)")).not.toContain("table.t");
    expect(blocks(data, WIDE)).toContain("table.t.cols-fixed td.tx");
    expect(blocks(data, WIDE)).toContain(".t-scroll[data-over]");
  });
  it("no longer has the separate table-cards sheet, and billing has no card rule for a box that is too narrow", () => {
    expect(css("index.css")).not.toContain("table-cards.css");
    const billing = css("billing.css");
    expect(blocks(billing, PHONE)).toContain(".billing-table table.t tbody td:empty{display:none}");
    expect(billing).not.toContain("data-cards");
  });
});

describe("one-row header from 768px", () => {
  it("keeps the top bar on one row, and folds the pickers into one button only up to 1099px", () => {
    const nav = css("nav.css");
    expect(blocks(nav, ROOMY)).toContain(".top{flex-wrap:nowrap}");
    const fold = blocks(nav, FOLD);
    expect(fold).toContain(".top .top-pick-btn{display:grid}");
    expect(fold).toContain(".top-pick-btn[data-on]::after");
    expect(fold).toContain(".top .top-pickers{");
    expect(fold).toContain("position:absolute");
    expect(fold).not.toMatch(/\.search span\{display:none|\.theme-btn\{display:none/);
    expect(nav.indexOf(".top-pick-btn{display:none}")).toBeLessThan(nav.indexOf(".top .top-pick-btn{display:grid}"));
    // The brand's name makes room for the search where the bar is tight.
    const tight = "(min-width:768px) and (max-width:1023.98px) and (min-height:601px),(min-width:1100px) and (max-width:1179.98px) and (min-height:601px)";
    expect(blocks(nav, tight)).toContain(".brand b{display:none}");
    expect(blocks(nav, "(min-width:1100px) and (max-width:1219.98px) and (min-height:601px)")).toContain(".search .kbd{display:none}");
  });
});

describe("Ask Score on tablets", () => {
  it("has no floating button between 768px and 1279px, and puts the top bar button there instead", () => {
    const gutter = blocks(css("layout.css"), GUTTER);
    expect(gutter).toContain(".main{padding-right:calc(var(--fab-h) + 36px");
    expect(css("layout.css").split("padding-right:calc(var(--fab-h)").length - 1).toBe(1);
    const score = css("score.css");
    expect(blocks(score, ASK_SCORE_TABLET)).toContain(".sfab{display:none}");
    expect(blocks(score, ASK_SCORE_TABLET)).toContain(".top .top-score{display:grid}");
    expect(score).not.toContain("102px - max");
  });
});

describe("two columns from 960px", () => {
  it("keeps the main and side columns side by side, with the side column narrower, from 960px", () => {
    const layout = css("layout.css");
    const twocol = blocks(layout, TWOCOL);
    expect(twocol).toContain("flex-wrap:nowrap");
    expect(twocol).toContain("clamp(280px,30%,340px)");
    // The e-signing wizard's side column takes the same widths as every other page's.
    expect(twocol).not.toContain("wiz-side");
    expect(twocol).toContain(":not(:has(>.grow-table,>.billing-main))");
    expect(blocks(css("score.css"), HERO_STACK)).toContain(".hero-card{grid-template-columns:minmax(0,1fr)}");
    expect(blocks(layout, LISTCOL)).toContain(".row>.grow.grow-table{flex:1 1 0}");
  });
});

describe("stepper on one line", () => {
  it("keeps each step label on one line at tablet widths", () => {
    expect(blocks(css("data.css"), COMPACT)).toContain(".steps-line .step{flex:1 1 auto;white-space:nowrap");
    expect(repo("src/app/(staff)/documents/generate/_components/GenerateWizard.tsx")).toContain('className="steps-line"');
    expect(repo("src/app/(staff)/documents/esigning/new/_components/NewEnvelopeWizard.tsx")).toMatch(/<div className="steps-line esg-steps">\s*<Stepper /);
    expect(blocks(css("esigning.css"), "(min-width:768px) and (max-width:899.98px) and (min-height:561px)")).toContain(".esg-steps .step { flex: 1 1 auto; }");
    // Below 900px the number sits over the label, so long labels still fit on one line.
    expect(blocks(css("data.css"), "(min-width:768px) and (max-width:899.98px) and (min-height:561px)")).toContain("flex-direction:column");
  });
});

describe("toasts, bulk bar and Ask Score sheets follow the same switch", () => {
  it("moves the overlays off the 900px switch", () => {
    expect(blocks(css("overlays.css"), PHONE)).toContain(".toast-wrap");
    expect(blocks(css("data.css"), PHONE)).toContain(".bulk-bar");
    const score = css("score.css");
    expect(blocks(score, PHONE)).toContain(".spanel:not(.max){top:auto");
    expect(blocks(score, WIDE)).toContain(".spanel.max");
  });
});

describe("the floating action bar", () => {
  it("sits above the dock only on phones, not on tablets up to 900px", () => {
    const bar = css("floating-bar.css");
    expect(blocks(bar, PHONE)).toContain(".floatbar { bottom: calc(var(--dock-h)");
    expect(blocks(bar, PHONE)).toContain(".floatbar .btn { min-height: 44px; }");
    expect(blocks(bar, "(max-width:900px)")).toBe("");
  });
});

describe("hand-written tables", () => {
  it.each([
    "src/app/(staff)/documents/vault/_components/financial/FinancialLinesEditor.tsx",
    "src/app/(staff)/setup/backup/_components/JobsCard.tsx",
    "src/app/(staff)/setup/connectors/_components/ConnectorUsageCard.tsx",
    "src/app/(staff)/setup/connectors/_components/ConnectorGroupCard.tsx",
  ])("%s sits in the shared resizable table box (class t-own)", (path) => {
    // Was className="t-own"; the box now comes from ResizableTableBox, which draws that class and the column grips.
    expect(repo(path)).toContain("<ResizableTableBox>");
  });
});

describe("a wide table never widens its card", () => {
  it("keeps grid columns from growing past their card, and sizes a table to its need only from the WIDE width", () => {
    expect(outsideMedia(css("layout.css"))).toContain(".row>.grow,.row>.side-col{min-width:0}");
    const data = css("data.css");
    expect(data.split("min-width:var(--t-need)").length - 1).toBe(1);
    expect(blocks(data, WIDE)).toContain("min-width:var(--t-need)");
  });
});

// What each wide list keeps in view on a tablet, and what it gives up first (ScrollBox).
describe("columns a list keeps on a tablet", () => {
  it.each([
    ["companies/_components/CompanyTable.tsx", 'keepKeys={["stage"]}'],
    ["contacts/_components/ContactsTable.tsx", 'hideFirst={["idNumber", "nationality"'],
    ["documents/vault/_components/VaultQueueTable.tsx", 'keepKeys={["statusLabel"]}'],
    ["documents/esigning/_components/EsigningQueueTable.tsx", 'keepKeys={["status"]}'],
    ["documents/generated/_components/GeneratedTable.tsx", 'keepKeys={["status"]}'],
    ["tasks/_components/TaskTable.tsx", 'keepKeys={["statusLabel", "dueLabel"]}'],
    ["deadlines/_components/DeadlineTable.tsx", 'keepKeys={["status", "due"]}'],
    ["services/_components/ServicesTable.tsx", 'keepKeys={["status"]}'],
    ["money/billing/_components/BillingTable.tsx", 'keepKeys={["timingLabel", "companyName", "amountLabel", "statusLabel"]}'],
  ])("%s says so", (path, prop) => {
    expect(repo("src/app/(staff)/" + path)).toContain(prop);
  });
});

describe("boxes round a table", () => {
  it("stretches the box in a vault panel and lets a stacked roles list use the full width", () => {
    expect(css("vault.css")).toContain(".vault-panel:not(.stack)>.t-scroll,.vault-panel:not(.stack)>.t-own");
    expect(css("people.css")).toContain("@media(max-width:959.98px){.roles-side{max-width:none}}");
  });
});

describe("e-signing from 768px", () => {
  const sheet = css("esigning.css");

  it.each(["esigning.css", "esigning-envelope.css", "esigning-fields.css"])("%s no longer switches to phone rules at 900px", (name) => {
    expect(blocks(css(name), "(max-width:900px)")).toBe("");
  });

  it("shows the fixed field bar, not the floating toolbar, wherever the side column is under the page", () => {
    const under = "(max-width:959.98px)";
    const block = blocks(sheet, under);
    expect(block).toContain(".fld-bar { display: none; }");
    expect(block).toContain(".fld-actbar { position: fixed;");
    expect(block).toContain("body:has(.fld-actbar:not(.inline)) .esg-nav { position: static; }");
    for (const [width, height] of [[390, 844], [844, 390], [768, 1024], [959, 768]]) expect(matches(under, width, height)).toBe(true);
    expect(matches(under, 960, 768)).toBe(false);
    expect(blocks(sheet, PHONE)).toContain(".esg-fields-step .wiz-side { position: static; }");
  });

  it("keeps the fixed field bar off the side rail, and low where no floating button is", () => {
    const rail = "(min-width:768px) and (max-width:959.98px) and (min-height:561px),(min-width:901px) and (max-width:959.98px)";
    expect(blocks(sheet, rail)).toContain(".fld-actbar:not(.inline) { left: calc(var(--rail-edge) + 12px); right: max(16px, env(safe-area-inset-right, 0px)); }");
    const low = "(min-width:768px) and (max-width:959.98px) and (min-height:561px)";
    expect(blocks(sheet, low)).toContain(".fld-actbar:not(.inline) { bottom: calc(16px + env(safe-area-inset-bottom, 0px)); }");
    expect(sheet.indexOf(".fld-actbar:not(.inline) { left:")).toBeGreaterThan(sheet.indexOf(".fld-actbar { position: fixed;"));
  });

  it("leaves no room under the wizard's bar for a button that is not there", () => {
    expect(blocks(sheet, WIDE)).toContain(".floatbar.esg-nav { bottom: 16px; }");
  });

  it("draws the list as a table: cards only up to 767px and on short screens, and no rule for the old card box", () => {
    const cards = "(min-width:641px) and (max-width:767.98px),(min-width:641px) and (max-width:900px) and (max-height:560px)";
    expect(blocks(sheet, cards)).toContain(".esg-list table.t td:has(> .esg-none) { display: none; }");
    for (const [width, height] of [[768, 1024], [820, 1180], [1024, 768]]) expect(matches(cards, width, height)).toBe(false);
    for (const [width, height] of [[700, 900], [844, 390]]) expect(matches(cards, width, height)).toBe(true);
    expect(sheet).not.toContain("data-cards");
    expect(blocks(sheet, WIDE)).toContain('.esg-list table.t td[data-l="Next reminder"] { padding-left: 10px; }');
    expect(css("data.css")).not.toContain(".esg-list");
  });

  it("draws the signers as cards only on phones, with no override left in the shared sheet", () => {
    expect(blocks(css("esigning-envelope.css"), PHONE)).toContain(".esg-signers table.t td { padding-inline: 0; }");
    expect(css("data.css")).not.toContain(".esg-signers");
  });

  describe("step 3", () => {
    const fields = css("esigning-fields.css");
    const stacked = "(max-width:959.98px)";
    const upright = "(min-width:768px) and (max-width:959.98px) and (min-height:561px)";

    it("puts the side column beside the page from 960px and stacks it below that", () => {
      expect(blocks(fields, stacked)).toContain("display: contents;");
      expect(matches(stacked, 959, 768)).toBe(true);
      expect(matches(stacked, 960, 768)).toBe(false);
    });

    it("puts the tools above the page on an upright tablet, leaving the selected field's card under it", () => {
      const block = blocks(fields, upright);
      expect(block).toMatch(/\.esg-fields-step \.esg-tools-card \{\s*order: -1;/);
      expect(block).toContain("repeat(auto-fill, minmax(150px, 1fr))");
      expect(block).not.toContain(".wiz-side");
      expect(matches(upright, 820, 1180)).toBe(true);
      expect(matches(upright, 390, 844)).toBe(false);
      expect(repo("src/app/(staff)/documents/esigning/new/_components/FieldToolsCard.tsx")).toContain('className="esg-tools-card"');
    });

    it("keeps what comes and goes from moving the page on an upright tablet", () => {
      expect(fields).not.toMatch(/esg-field-notes[^{}]*\{[^}]*order:/);
      expect(blocks(fields, upright)).toMatch(/\.esg-tools-card \.chips \{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\);/);
    });

    it("keeps the side column pinned from 960px, scrolling inside itself", () => {
      const pinned = "(min-width:960px) and (min-height:561px)";
      const short = "(min-width:901px) and (max-height:560px)";
      expect(blocks(fields, pinned)).toContain("max-height: calc(100dvh - var(--top-h,0px) - 32px);");
      expect(blocks(fields, pinned)).toContain("overflow-y: auto;");
      // Room to scroll the last buttons clear of the wizard's bar.
      expect(blocks(fields, pinned)).toContain("padding: 2px 2px 72px;");
      expect(blocks(fields, pinned)).toContain("scroll-padding-bottom: 72px;");
      expect(blocks(fields, TWOCOL)).not.toContain("position: static");
      // A tablet held sideways has about 700px of browser height: still pinned, and nothing turns it static there.
      for (const [width, height] of [[1024, 700], [1180, 740], [1024, 768]]) {
        expect(matches(pinned, width, height)).toBe(true);
        expect(matches(short, width, height)).toBe(false);
      }
      expect(blocks(fields, short)).toContain("position: static;");
      expect(fields).not.toContain("max-height: 759px");
    });

    it("fits the narrow side column of two-column tablets", () => {
      const block = blocks(fields, TWOCOL);
      expect(block).toMatch(/\.btn\.esg-auto-place \{\s*height: auto;\s*min-height: 38px;\s*padding-block: 8px;\s*white-space: normal;\s*text-align: center;/);
      expect(block).toMatch(/\.row\.esg-fields-step \.ftools \{\s*grid-template-columns: repeat\(auto-fill, minmax\(min\(120px, 100%\), 1fr\)\);/);
      expect(block).toMatch(/\.esg-fields-step \.chips \.chip \{[^}]*white-space: normal;/);
    });
  });
});

describe("a table without set column widths", () => {
  it("is drawn tight before any column is hidden, and breaks words only when it must", () => {
    const wide = blocks(css("data.css"), WIDE);
    expect(wide).toContain(".t-scroll>table.t:not(.cols-fixed) :is(.cell-clip,.cell-wrap){overflow-wrap:break-word}");
    expect(wide).toContain(".t-scroll[data-tight]>table.t th{white-space:normal}");
    expect(wide).toContain(".t-scroll[data-tight]>table.t td{padding-inline:4px}");
  });
  it("keeps the Financial periods button column, whose key is not an action key", () => {
    expect(repo("src/app/(staff)/companies/[id]/_components/FinancialPeriodsCard.tsx")).toContain('keepKeys={["id"]}');
  });
});

describe("before the table is measured", () => {
  it("lets a wide table scroll instead of being cut off, and forces a width only when the box says so", () => {
    const wide = blocks(css("data.css"), WIDE);
    expect(wide).toContain(".t-scroll:not([data-ready]){overflow-x:auto");
    expect(wide).toContain(".t-scroll[data-over][data-stretch]>table.t{min-width:var(--t-need)}");
  });
});

describe("client page facts row", () => {
  const sheet = css("companies.css");
  it("shows five columns with rules on a wide screen", () => {
    expect(outsideMedia(sheet)).toContain(".co-facts{display:grid;grid-template-columns:repeat(5,minmax(0,1fr))");
  });
  it("wraps to three columns on a tablet and two on a narrow tablet, never four and one", () => {
    expect(blocks(sheet, COMPACT)).toContain(".co-facts{grid-template-columns:repeat(3,minmax(0,1fr))");
    expect(blocks(sheet, "(min-width:768px) and (max-width:899.98px) and (min-height:561px)")).toContain(".co-facts{grid-template-columns:repeat(2,minmax(0,1fr))");
    expect(sheet).not.toContain("auto-fit,minmax(200px");
  });
  it("stacks label and value pairs on a phone", () => {
    expect(blocks(sheet, PHONE)).toContain(".co-facts{grid-template-columns:minmax(0,1fr)");
  });
});
