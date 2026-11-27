// A screen-paths entry is a string (signed-in path) or { path, signedOut?, public?, expectStatus? }.
export function normalizeEntry(entry) {
  if (typeof entry === "string") return { path: entry, signedOut: false, public: false };
  return {
    path: entry.path,
    signedOut: entry.signedOut === true,
    public: entry.public === true,
    expectStatus: typeof entry.expectStatus === "number" ? entry.expectStatus : undefined,
  };
}
