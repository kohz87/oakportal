import { expect } from "vitest";
import { postResponse, type PostRoute } from "./paged-form-post-response";

// The address a post sent the person to.
export async function post(route: PostRoute, publicId: string, build: (data: FormData) => void, ip?: string): Promise<URL> {
  const res = await postResponse(route, publicId, build, ip);
  expect(res.status).toBe(303);
  return new URL(res.headers.get("location") ?? "", "http://forms.test");
}
