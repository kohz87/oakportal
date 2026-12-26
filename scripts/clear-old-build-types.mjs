#!/usr/bin/env node
// Runs before every build (package.json, "build"). Usage: node scripts/clear-old-build-types.mjs [folder of the app]
// Next.js writes a type file for each page into .next/types and .next-public/types, and tsconfig.json reads both. After an
// update the other program's folder still names pages that are gone, and the build stopped there. Each build writes its own
// type files again, and a running program never reads them.
import { rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
for (const built of [".next", ".next-public"]) rmSync(join(root, built, "types"), { recursive: true, force: true });
