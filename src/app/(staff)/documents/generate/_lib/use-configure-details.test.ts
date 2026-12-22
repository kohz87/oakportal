import { describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({ loading: true }));
vi.mock("../actions/load-configure-details-action", () => ({ loadConfigureDetailsAction: vi.fn() }));
// What stays on the page while newer values load: those of the person picked before.
vi.mock("./use-server-values", () => ({
  useServerValues: () => ({ values: { c1: { missing: ["company.uen"], people: { "nominee.idNumber": "Z••••2473" } } }, loading: server.loading, error: null }),
}));

import { useConfigureDetails } from "./use-configure-details";

describe("useConfigureDetails", () => {
  // Regression: after picking somebody else, the ID number of the person before stood under the new name until the answer came.
  it("gives nobody's details while the details of a new pick load, and keeps what the records lack", () => {
    server.loading = true;
    expect(useConfigureDetails(null, false)).toEqual({ values: { c1: { missing: ["company.uen"], people: {} } }, loading: true, error: null });
    server.loading = false;
    expect(useConfigureDetails(null, false).values.c1!.people).toEqual({ "nominee.idNumber": "Z••••2473" });
  });
});
