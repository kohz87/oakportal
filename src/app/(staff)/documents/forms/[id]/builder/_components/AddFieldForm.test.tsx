import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const state = vi.hoisted(() => ({ slots: { values: [] as unknown[], next: 0 }, ensure: vi.fn(), refresh: vi.fn(), reading: false }));
vi.mock("react", async (original) => ({
  ...(await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), state.slots),
  useId: () => "id",
  useTransition: () => [state.reading, (run: () => void) => run()],
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: state.refresh }) }));
vi.mock("../actions/add-form-field-action", () => ({ addFormFieldAction: vi.fn() }));
vi.mock("../../../actions/ensure-built-in-option-lists-action", () => ({ ensureBuiltInOptionListsAction: state.ensure }));
vi.mock("@/app/(staff)/_shared/use-kept-form", () => ({ useKeptForm: () => ({ state: null, blocked: false, formProps: {} }) }));

import { AddFieldForm } from "./AddFieldForm";

const presets = [
  { id: "p1", name: "Countries", optionCount: 250 },
  { id: "p2", name: "SSIC 2025", optionCount: 1700 },
  { id: "p3", name: "ZZ UX TEST empty ssic", optionCount: 0, builtInKey: "ssic" },
  { id: "p4", name: "ZZ UX TEST empty other", optionCount: 0 },
];
describe("AddFieldForm: dropdown from a list", () => {
  const draw = () => {
    state.slots.next = 0;
    return AddFieldForm({ formId: "f1", presets, onClose: () => {} });
  };
  const typeSelect = (tree: ReturnType<typeof draw>) => findElements(tree, (el) => el.type !== "input" && Array.isArray(el.props.options) && el.props.options.some((o: { value: string }) => o.value === "DROPDOWN"))[0]!;

  beforeEach(() => {
    state.slots.values.length = 0;
    state.ensure.mockReset().mockResolvedValue({ ok: true });
    state.refresh.mockReset();
  });

  it("offers 'Dropdown from a list' next to Dropdown, and no list box until it is chosen", () => {
    const tree = draw();
    const labels = (typeSelect(tree).props.options as { value: string; label: string }[]).map((o) => o.label);
    expect(labels.indexOf("Dropdown from a list")).toBe(labels.indexOf("Dropdown") + 1);
    expect(findElements(tree, (el) => el.props.name === "presetId")).toHaveLength(0);
    expect(state.ensure).not.toHaveBeenCalled();
  });

  // Regression: the line went as soon as the lists were made, a moment before the page showed them.
  it("says it is getting the lists until the page has been read again", async () => {
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    draw();
    await Promise.resolve();
    const waiting = () => findElements(draw(), (el) => el.props.children === "Getting the lists...").length;
    expect(state.refresh).toHaveBeenCalledOnce();
    state.reading = true;
    expect(waiting()).toBe(1);
    state.reading = false;
    expect(waiting()).toBe(0);
  });

  it("choosing it asks which list, saves a Dropdown, and makes the built-in lists once", async () => {
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    const tree = draw();
    const picker = findElements(tree, (el) => el.props.name === "presetId")[0]!;
    expect((picker.props.options as { label: string }[]).map((o) => o.label)).toEqual(["Choose a list", "Countries (250)", "SSIC 2025 (1700)", "ZZ UX TEST empty ssic (0)", "ZZ UX TEST empty other (0)"]);
    expect(picker.props.required).toBe(true);
    expect(findElements(tree, (el) => el.props.type === "hidden" && el.props.name === "type")[0]!.props.value).toBe("DROPDOWN");
    // The typed-choices box is not offered for it.
    expect(findElements(tree, (el) => el.props.name === "choices")).toHaveLength(0);
    draw();
    expect(state.ensure).toHaveBeenCalledTimes(1);
    await Promise.resolve();
    expect(state.refresh).toHaveBeenCalled();
  });

  it("posts that a list was meant, so the server can refuse a missing one", () => {
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    expect(findElements(draw(), (el) => el.props.type === "hidden" && el.props.name === "fromList")[0]!.props.value).toBe("1");
    expect(findElements(draw(), (el) => el.props.name === "fromList")).toHaveLength(1);
  });

  it("shows why the lists could not be made, and tries again when the option is chosen again", async () => {
    state.ensure.mockResolvedValue({ ok: false, error: "ZZ UX TEST no lists", fieldErrors: {} });
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    draw();
    await Promise.resolve();
    await Promise.resolve();
    const failed = draw();
    expect(findElements(failed, (el) => Array.isArray(el.props.messages) && el.props.messages[0] === "ZZ UX TEST no lists")).toHaveLength(1);
    expect(state.refresh).not.toHaveBeenCalled();
    typeSelect(failed).props.onChange({ target: { value: "DROPDOWN" } });
    draw();
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    draw();
    expect(state.ensure).toHaveBeenCalledTimes(2);
  });

  const note = (tree: ReturnType<typeof draw>) => findElements(tree, (el) => typeof el.props.children === "string" && el.props.children.startsWith("This list has no items yet."));
  const pick = (id: string) => {
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    findElements(draw(), (el) => el.props.name === "presetId")[0]!.props.onChange({ target: { value: id } });
    return draw();
  };

  it("says so under the box when the chosen list has no items, and says where to fill the SSIC list", () => {
    expect(note(pick("p1"))).toHaveLength(0);
    expect(note(pick("p4"))[0]!.props.children).toBe("This list has no items yet.");
    expect(note(pick("p3"))[0]!.props.children).toBe("This list has no items yet. Add them in Setup, SSIC codes.");
  });

  it("treats a dropped connection like a refusal: the waiting line goes, a message shows, and choosing again retries", async () => {
    state.ensure.mockRejectedValue(new Error("ZZ UX TEST offline"));
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    draw();
    await Promise.resolve();
    await Promise.resolve();
    const failed = draw();
    expect(findElements(failed, (el) => el.props.children === "Getting the lists...")).toHaveLength(0);
    expect(findElements(failed, (el) => Array.isArray(el.props.messages) && el.props.messages[0] === "The lists could not be made. Try again.")).toHaveLength(1);
    typeSelect(failed).props.onChange({ target: { value: "DROPDOWN" } });
    draw();
    typeSelect(draw()).props.onChange({ target: { value: "DROPDOWN_FROM_LIST" } });
    draw();
    expect(state.ensure).toHaveBeenCalledTimes(2);
  });
});
