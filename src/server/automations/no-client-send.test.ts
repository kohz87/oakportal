import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Nothing reaches a client unattended. This follows every import, however many files deep, from the automation code and from the
// appliers it calls, and fails if any path arrives at a module that sends mail, sends or finalises a document, runs a client-facing
// stage, or runs the whole applier list (which holds the envelope and document request senders).
const SRC = join(process.cwd(), "src");
const FORBIDDEN = [
  /^lib\/mail\/(send|deliver|queue)[^/]*$/,
  /^server\/admin-identity\/deliver-mail$/,
  /^server\/agreements\/send-/,
  /^server\/esigning\/(send|deliver|remind)[^/]*$/,
  /^server\/generation\/finalise-/,
  /^server\/generation\/lock-finalised-document$/,
  /^server\/requests\/send-/,
  /^server\/tasks\/stages\/send-/,
  /^server\/intake\/run-appliers$/,
  /^server\/intake\/appliers\/(applier-registry|send-envelope-applier|document-request-applier)$/,
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return path.endsWith(".ts") && !path.endsWith(".test.ts") ? [path] : [];
  });
}

// The files a source file really loads: type-only imports are left out, as they are gone at run time.
function importsOf(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const found = [...text.matchAll(/^\s*(?:import|export)\s+(?!type\s)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm), ...text.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)(?!\.[A-Z])/g)];
  return found.flatMap((match) => {
    const spec = match[1]!;
    if (!spec.startsWith("@/") && !spec.startsWith(".")) return [];
    const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : resolve(dirname(file), spec);
    const path = [base + ".ts", base + ".tsx", join(base, "index.ts")].find((candidate) => existsSync(candidate));
    return path ? [path] : [];
  });
}

const nameOf = (file: string) => relative(SRC, file).replace(/(\/index)?\.tsx?$/, "");

// Each forbidden module reached from the roots, with the chain of imports that leads to it.
function forbiddenFrom(roots: string[]): string[] {
  const from = new Map<string, string | null>(roots.map((root) => [root, null]));
  const queue = [...roots];
  const found: string[] = [];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (FORBIDDEN.some((rule) => rule.test(nameOf(file)))) {
      const chain: string[] = [];
      for (let at: string | null = file; at !== null; at = from.get(at)!) chain.unshift(nameOf(at));
      found.push(chain.join(" -> "));
      continue;
    }
    for (const next of importsOf(file)) {
      if (from.has(next)) continue;
      from.set(next, file);
      queue.push(next);
    }
  }
  return found;
}

const ROOTS = [
  ...["server/automations", "lib/automations", "lib/ctx"].flatMap((folder) => sourceFiles(join(SRC, folder))),
  ...["auto-apply-proposal", "link-proposal-for-automation", "claim-auto-apply", "settle-auto-apply", "appliers/contact-applier", "appliers/company-profile-applier", "appliers/new-contact-applier"].map(
    (name) => join(SRC, "server/intake", name + ".ts"),
  ),
];

describe("automations cannot reach a client-facing send", () => {
  it("no chain of imports from automation code arrives at one", () => {
    expect(forbiddenFrom(ROOTS)).toEqual([]);
  });

  // So that a change to the way files are read cannot leave the check above passing on nothing.
  it("finds the chain where there is one", () => {
    expect(forbiddenFrom([join(SRC, "server/intake/apply-proposal.ts")]).length).toBeGreaterThan(0);
  });

  it("forbids modules that exist", () => {
    const names = sourceFiles(SRC).map(nameOf);
    for (const rule of FORBIDDEN) expect(names.some((name) => rule.test(name)), String(rule)).toBe(true);
  });
});
