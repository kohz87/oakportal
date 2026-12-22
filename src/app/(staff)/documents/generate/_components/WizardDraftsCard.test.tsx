import { beforeEach, describe, expect, it, vi } from "vitest";
import { ListRow } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { WizardDraftsCard, type WizardDraftsCardProps } from "./WizardDraftsCard";

const hooks = vi.hoisted(() => ({ slots: [] as unknown[], next: 0, dispatched: [] as unknown[] }));
const remove = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock("react", async (original) => {
  const { stubReactHooks } = await import("../../../../../../tests/helpers/stub-react-hooks");
  return stubReactHooks(await original<typeof import("react")>(), hooks);
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/components/ui", async (original) => ({ ...(await original<typeof import("@/components/ui")>()), useToast: () => ({ toast }) }));
vi.mock("../actions/delete-wizard-draft-action", () => ({ deleteWizardDraftAction: remove }));

describe("WizardDraftsCard", () => {
  let onDeleted: (id: string) => void;

  beforeEach(() => {
    hooks.slots.length = 0;
    hooks.next = 0;
    remove.mockReset();
    toast.mockReset();
    router.replace.mockReset();
    router.refresh.mockReset();
    onDeleted = vi.fn();
  });

  function props(overrides: Partial<WizardDraftsCardProps> = {}): WizardDraftsCardProps {
    return {
      drafts: [
        {
          id: "ZZ-DRAFT-1",
          title: "ZZ UX TEST batch",
          step: 2,
          templateCount: 1,
          companyCount: 1,
          values: [],
          updatedAt: "2026-12-17T06:05:00.000Z",
        },
      ],
      activeId: null,
      onDeleted,
      ...overrides,
    };
  }

  // Calls the card afresh, as a re-render would, and returns the Delete button of the first draft.
  function deleteButton(p: WizardDraftsCardProps) {
    hooks.next = 0;
    const tree = WizardDraftsCard(p);
    const [row] = findElements(tree, (el) => el.type === ListRow);
    return findElements(row.props.right, (el) => el.props.variant === "danger")[0];
  }

  it("calls onDeleted with the draft's id after the server deletes it", async () => {
    remove.mockResolvedValue({ ok: true });
    await (deleteButton(props()).props.onClick() as Promise<void>);
    expect(remove).toHaveBeenCalledWith("ZZ-DRAFT-1");
    expect(onDeleted).toHaveBeenCalledWith("ZZ-DRAFT-1");
    expect(toast).toHaveBeenCalledWith("Draft deleted");
  });

  it("does not call onDeleted when the delete is refused, and shows why", async () => {
    remove.mockResolvedValue({ ok: false, error: "The draft could not be deleted.", fieldErrors: {} });
    await (deleteButton(props()).props.onClick() as Promise<void>);
    expect(onDeleted).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith("The draft could not be deleted.");
  });

  // Regression: with exactly 50 drafts the card said to delete one to see an older one, though none was hidden.
  it("says an older draft is hidden only when one is", () => {
    const many = Array.from({ length: 50 }, (_, i) => ({ ...props().drafts[0]!, id: "ZZ-DRAFT-" + i }));
    const text = (p: WizardDraftsCardProps) => JSON.stringify(WizardDraftsCard(p), (key, value) => (key === "type" || key === "right" ? undefined : value));
    hooks.next = 0;
    expect(text(props({ drafts: many }))).not.toContain("newest");
    hooks.next = 0;
    expect(text(props({ drafts: many, hasOlder: true }))).toContain("newest");
  });
});
