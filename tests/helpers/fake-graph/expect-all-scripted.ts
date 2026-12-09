import { vi } from "vitest";
import { installedFakes } from "./installed-fakes";

// For afterEach: undoes the fetch stub and fails the test when any fake Graph installed in it got a request nobody scripted.
export function expectAllScripted(): void {
  const fakes = installedFakes.splice(0);
  vi.unstubAllGlobals();
  for (const fake of fakes) fake.expectAllScripted();
}
