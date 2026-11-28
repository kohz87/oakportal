import path from "node:path";
import { fileURLToPath } from "node:url";

// Folders tried in order: OAK_FONTS_DIR, assets/fonts under the working directory, then assets/fonts found by walking
// up from this module (src/lib/pdf-fonts -> app root). See docs/DEPLOY.md.
export function fontDirCandidates(): string[] {
  const dirs: string[] = [];
  if (process.env.OAK_FONTS_DIR) dirs.push(process.env.OAK_FONTS_DIR);
  dirs.push(path.join(process.cwd(), "assets", "fonts"));
  try {
    dirs.push(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "assets", "fonts"));
  } catch {
    // import.meta.url unavailable in some bundles: the other candidates still apply
  }
  return dirs;
}
