import { beforeEach, describe, expect, it, vi } from "vitest";
import { ValueMenu } from "@/components/ui";
import { findElements } from "../../../../../../tests/helpers/find-elements";
import { FormSortMenu } from "./FormSortMenu";

const navigation = vi.hoisted(() => ({ replace: vi.fn(), params: new URLSearchParams() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: navigation.replace }),
  useSearchParams: () => navigation.params,
}));

function menu() {
  return findElements(FormSortMenu(), (element) => element.type === ValueMenu)[0]!;
}

describe("FormSortMenu", () => {
  beforeEach(() => {
    navigation.replace.mockClear();
    navigation.params = new URLSearchParams();
  });

  it("shows the current sort with a tick and the default is last changed", () => {
    expect(menu().props.value).toBe("Last changed");
    const items = menu().props.items as { value: string; label: string; current?: boolean }[];
    expect(items.map((item) => item.label)).toEqual(["Last changed", "Newest first", "Name A to Z"]);
    expect(items.filter((item) => item.current).map((item) => item.value)).toEqual(["updated"]);
  });

  it("shows the sort named in the URL", () => {
    navigation.params = new URLSearchParams("sort=created");
    expect(menu().props.value).toBe("Newest first");
    expect((menu().props.items as { current?: boolean; value: string }[]).find((item) => item.current)?.value).toBe("created");
  });

  it("moves to the picked sort and keeps the search and the status", () => {
    navigation.params = new URLSearchParams("q=intake&status=draft&sort=updated");
    menu().props.onPick("name");
    expect(navigation.replace).toHaveBeenCalledWith("/documents/forms?q=intake&status=draft&sort=name", { scroll: false });
  });

  it("keeps only the sort when there is no search or status", () => {
    menu().props.onPick("created");
    expect(navigation.replace).toHaveBeenCalledWith("/documents/forms?sort=created", { scroll: false });
  });
});
