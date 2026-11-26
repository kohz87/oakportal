import * as upngModule from "@pdf-lib/upng";

export type UpngApi = typeof upngModule;

// The package is CommonJS and keeps its codec on the default export. Bundlers and Node expose that default at one
// level or two, so unwrap until the codec's own functions are reached.
const loaded = upngModule as unknown as { default?: unknown };
const inner = loaded.default as { default?: UpngApi } & Partial<UpngApi> | undefined;
export const UPNG: UpngApi = (inner?.default ?? inner ?? upngModule) as UpngApi;
