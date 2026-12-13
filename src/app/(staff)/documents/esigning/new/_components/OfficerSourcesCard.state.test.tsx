import { beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui";
import { findElements } from "../../../../../../../tests/helpers/find-elements";
import type { SignerSource } from "../_lib/signer-source-types";
import { OfficerSourcesCard } from "./OfficerSourcesCard";
import { SignerPersonRow } from "./SignerPersonRow";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
const officers = vi.hoisted(() => [
  { key: "a", name: "Mei Ling Tan", role: "Director", email: "", address: "", contactId: null, officerId: "a" },
  { key: "b", name: "Ravi Kumar", role: "Director", email: "", address: "", contactId: null, officerId: "b" },
]);
vi.mock("react", async (original) => (await import("../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));
vi.mock("../actions/load-signer-sources-action", () => ({ loadSignerSourcesAction: async () => ({ ok: true, officers, contacts: [] }) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));

const onAddAll = vi.fn<(sources: SignerSource[]) => string[]>(() => []);
const onPending = vi.fn();
describe("OfficerSourcesCard", () => {
  const card = () => {
    slots.next = 0;
    return OfficerSourcesCard({ companyId: "c", companyName: "Kopi", isAdded: () => false, whyNot: () => null, onAddAll, onAdd: () => undefined, onPending });
  };
  const rows = () => findElements(card(), (element) => element.type === SignerPersonRow).map((element) => element.props);
  const lines = () => findElements(card(), (element) => element.props.role === "status").map((element) => element.props.children);
  const addEveryone = () => findElements(card(), (element) => element.type === Button)[0]!.props.onClick();

  beforeEach(async () => {
    slots.values.length = 0;
    vi.clearAllMocks();
    card();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

    it("leaves a row with a typed email out of Add everyone, and names it until it is dealt with", () => {
      rows()[0]!.onPending(true);
      expect(onPending).toHaveBeenCalledWith("person:a", true);
      addEveryone();
      expect(onAddAll).toHaveBeenCalledWith([officers[1]]);
      expect(lines()).toEqual(["Mei Ling Tan has an email typed: add them on their row."]);
      rows()[0]!.onPending(false);
      expect(lines()).toEqual([]);
      rows()[0]!.onPending(true);
      expect(lines()).toEqual([]);
    });

    it("shows a newly linked officer's email in place", () => {
      rows()[1]!.onAdd({ ...officers[1], email: "ravi@kopi.example", contactId: "contact-9" });
      expect(rows()[1]!.person).toMatchObject({ contactId: "contact-9", email: "ravi@kopi.example" });
      expect(rows()[0]!.person).toEqual(officers[0]);
    });
});
