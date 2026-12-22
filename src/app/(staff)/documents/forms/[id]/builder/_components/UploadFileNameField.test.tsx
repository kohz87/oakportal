import { beforeEach, describe, expect, it, vi } from "vitest";
import { findElements } from "../../../../../../../../tests/helpers/find-elements";

const slots = vi.hoisted(() => ({ values: [] as unknown[], next: 0 }));
// The helper stands in for state, so the field can be called as a function, typed into and called again.
vi.mock("react", async (original) => (await import("../../../../../../../../tests/helpers/mock-react-hooks")).mockReactHooks(await original(), slots));

import { FILE_NAME_VARIABLES, UPLOAD_FILE_NAME_VARIABLES } from "@/server/forms/file-name-variables";
import { FileNameBox } from "../../../_components/FileNameBox";
import { UploadFileNameField } from "./UploadFileNameField";

const questions = [{ key: "passport", label: "Passport" }];
const keys = ["name", "passport"];

beforeEach(() => {
  slots.values.length = 0;
});

describe("UploadFileNameField", () => {
  const render = (value: string) => {
    slots.next = 0;
    return UploadFileNameField({ value, questions, keys });
  };
  const box = (tree: ReturnType<typeof render>) => findElements(tree, (element) => element.type === FileNameBox)[0]!;

  it("is the file name box of the upload question, holding what is typed", () => {
    expect(box(render("[name] card")).props).toMatchObject({ label: "File name", name: "rule:uploadFileNameTemplate", value: "[name] card" });
    box(render("[name] card")).props.onChange("Identification card");
    expect(box(render("[name] card")).props.value).toBe("Identification card");
  });

  it("offers the response details, the upload details and the answers, and knows every question key", () => {
    const props = box(render("")).props;
    expect(props.variables).toEqual([...FILE_NAME_VARIABLES, ...UPLOAD_FILE_NAME_VARIABLES]);
    expect(props.questions).toEqual(questions);
    expect(props.known).toEqual(expect.arrayContaining(["form_title", "file_index", "name", "passport"]));
  });

  it("says that a blank name keeps the original name and that received files change too", () => {
    const note = findElements(render(""), (element) => element.type === "p")[0]!.props.children;
    expect(note).toContain("Leave blank to keep the original name");
    expect(note).toContain("Files already received show this name too.");
  });
});
