import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { statusLabel } from "@/components/ui/statusLabel";
import { humanizeEnum } from "./humanize-enum";

// Whole words only, so stored names (FINALIZED, finalizedAt) are left alone, and so is a file name.
const AMERICAN = /\bfinaliz(?:e|es|ed|ing|ation)\b(?!-)/i;

describe("the word finalise", () => {
  it("is spelled one way wherever a person reads it", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file) && !file.startsWith("generated") && !file.endsWith("finalise-spelling.test.ts"));
    expect(files.length).toBeGreaterThan(1000);
    const found = files.flatMap((file) => readFileSync(join("src", file), "utf8").split("\n").flatMap((line, index) => (AMERICAN.test(line.replaceAll("FINALIZED", "")) ? [file + ":" + (index + 1)] : [])));
    expect(found).toEqual([]);
  });

  it("is spelled the same when the word comes from the stored status", () => {
    expect([humanizeEnum("FINALIZED"), statusLabel("FINALIZED")]).toEqual(["Finalised", "Finalised"]);
  });
});
