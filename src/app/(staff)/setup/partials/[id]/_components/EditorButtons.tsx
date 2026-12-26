import { PartialSaveButton } from "./PartialSaveButton";

// The two header buttons of the section editor: keep a draft, or publish the next version.
export function EditorButtons({ version }: { version: number }) {
  return (
    <>
      <PartialSaveButton intent="draft">Save draft</PartialSaveButton>
      <PartialSaveButton intent="publish" primary>
        {"Publish version " + version}
      </PartialSaveButton>
    </>
  );
}
