import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chromePath } from "@/lib/pdf/chrome-path";

// Whether this computer has both Chrome and LibreOffice, so that a test can really print with them.
export const canPrintBoth = (): boolean => existsSync(chromePath()) && spawnSync("soffice", ["--version"]).status === 0;
