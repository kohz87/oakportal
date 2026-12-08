import { vi } from "vitest";
import { createFakeGraph, type FakeGraph } from "./create-fake-graph";
import { installedFakes } from "./installed-fakes";

// A new fake Graph put in place of fetch for the current test. In afterEach call expectAllScripted() (install-fake-graph's partner in
// expect-all-scripted.ts), which also undoes the stub.
export function installFakeGraph(): FakeGraph {
  const fake = createFakeGraph();
  installedFakes.push(fake);
  vi.stubGlobal("fetch", fake.fetch);
  return fake;
}
