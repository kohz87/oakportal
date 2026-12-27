import { readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";

const app = resolve(__dirname, "../..");
const filesOf = (name: string) => {
  const config = ts.readConfigFile(join(app, name), ts.sys.readFile).config as object;
  return ts.parseJsonConfigFileContent(config, ts.sys, app).fileNames.map((file) => relative(app, file));
};

it("a build reads the types of the whole app and of no test, so it stays under the memory Node gives it", () => {
  expect(readFileSync(join(app, "next.config.ts"), "utf8")).toContain('typescript: { tsconfigPath: "tsconfig.build.json" }');
  const isTest = (file: string) => file.startsWith("tests/") || /\.test\.tsx?$/.test(file);
  const inBuild = filesOf("tsconfig.build.json").filter((file) => !file.startsWith(".next"));
  expect(inBuild.filter(isTest)).toEqual([]);
  // The check (npm run check) reads the tests as well, and everything the build reads.
  const inCheck = filesOf("tsconfig.json");
  expect(inCheck.filter((file) => file.startsWith("src/") && !isTest(file)).filter((file) => !inBuild.includes(file))).toEqual([]);
  expect(inBuild.filter((file) => !inCheck.includes(file))).toEqual([]);
});
