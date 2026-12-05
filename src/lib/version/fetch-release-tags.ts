import { z } from "zod";
import { readCappedBody } from "./read-capped-body";
import type { UpdateFetcher } from "./update-check-types";

export const UPDATE_TIMEOUT_MS = 10_000;
export const UPDATE_MAX_BODY_BYTES = 512 * 1024;
const TagsSchema = z.array(z.object({ name: z.string() }));

// The tag names on the first page (100 tags, GitHub's own order, which is not guaranteed newest first) of a public GitHub
// repository. A repository with more than 100 tags could hide its newest release; the highest vX.Y.Z of those 100 is used.
// No cookies, no redirects, 10 s limit, answer size capped. Throws on any failure (network, HTTP status, too large, not the
// expected JSON); an HTTP status travels in the error's cause so the caller can explain it.
export async function fetchReleaseTags(repo: string, fetcher: UpdateFetcher, timeoutMs: number = UPDATE_TIMEOUT_MS): Promise<string[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher("https://api.github.com/repos/" + repo + "/tags?per_page=100", {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "Oakportal-update-check" },
      signal: controller.signal,
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      throw new Error("GitHub answered " + response.status, { cause: { httpStatus: response.status } });
    }
    const text = await readCappedBody(response, UPDATE_MAX_BODY_BYTES);
    return TagsSchema.parse(JSON.parse(text)).map((tag) => tag.name);
  } finally {
    clearTimeout(timer);
  }
}
