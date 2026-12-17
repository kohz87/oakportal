import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import { OfficerSourcesCard } from "./OfficerSourcesCard";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("@/lib/db/client", () => ({ db: {} }));

const people: SignerSource[] = [
  { key: "a", name: "ZZ UX TEST Mei Ling", role: "Director", email: "", address: "", contactId: null, officerId: "a" },
  { key: "b", name: "ZZ UX TEST Ravi", role: "Director", email: "", address: "", contactId: null, officerId: "b" },
];

const onAddAll = vi.fn<(sources: SignerSource[]) => string[]>(() => ["ZZ UX TEST Ravi was left out."]);
describe("OfficerSourcesCard Add everyone", () => {
  const card = () => {
    slots.next = 0;
    return OfficerSourcesCard({ companyName: "ZZ UX TEST", people, status: "done", isAdded: (person) => person.key === "a", onAddAll, onAdd: () => undefined });
  };

  beforeEach(() => {
    slots.values.length = 0;
    vi.clearAllMocks();
  });

  it("adds those not added yet and says who was left out", () => {
    findElements(card(), (element) => element.type === Button)[0]!.props.onClick();
    expect(onAddAll).toHaveBeenCalledWith([people[1]]);
    expect(findElements(card(), (element) => element.props.role === "status").map((element) => element.props.children)).toEqual([
      "ZZ UX TEST Ravi was left out.",
    ]);
  });
});
