import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MemberRow } from "../_lib/to-member-rows";

// The component's search query is the first state in the render that starts as "", so the test presets it through the mocked useState.
// The preset is used once: a child that also starts a state as "" gets its own.
const ctl = vi.hoisted(() => ({ q: null as string | null }));
vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: (initial: unknown) => {
      if (initial !== "" || ctl.q === null) return actual.useState(initial);
      const preset = ctl.q;
      ctl.q = null;
      return [preset, () => undefined];
    },
  };
});
vi.mock("./MemberRowActions", () => ({ MemberRowActions: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/setup/users",
  useSearchParams: () => new URLSearchParams(),
}));

import { UsersTable } from "./UsersTable";

const arjun: MemberRow = {
  userId: "u1",
  name: "Arjun Nair",
  email: "arjun.nair@oaktree.example",
  roleId: "r1",
  roleName: "Staff",
  status: "ACTIVE",
  statusLabel: "Active",
  statusTone: "green",
  lastLabel: "Today",
  companiesLabel: "All companies",
  isSelf: false,
  microsoftLinked: false,
};

beforeEach(() => {
  ctl.q = null;
});

describe("UsersTable", () => {
  it("says no users match a search, and offers Clear search", () => {
    ctl.q = "zzz";
    const html = renderToStaticMarkup(<UsersTable roles={[]} canUpdate={false} canRemove={false} rows={[arjun]} />);
    expect(html).toContain("No users match “zzz”");
    expect(html).toContain("Clear search");
    expect(html).not.toContain("No users yet");
  });

  it("says no users exist yet only for an empty workspace", () => {
    const html = renderToStaticMarkup(<UsersTable roles={[]} canUpdate={false} canRemove={false} rows={[]} />);
    expect(html).toContain("No users yet");
    expect(html).not.toContain("Clear search");
  });
});
