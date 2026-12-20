import { Field, SectionLabel, SelectInput, TextInput, TogglePill } from "@/components/ui";
import type { EditableField } from "../_lib/editable-field";
import type { FieldSetup } from "../_lib/field-setup";
import { INFO_TYPE_OPTIONS } from "../_lib/info-type-options";
import { FaqItemsEditor } from "./FaqItemsEditor";
import { FaqSettingsFields } from "./FaqSettingsFields";
import { HtmlOrSourceEditor } from "./HtmlOrSourceEditor";
import { InfoTintPicker } from "./InfoTintPicker";

export interface InfoBlockFieldsProps {
  /** The paragraph being edited. Kept in the props for the parent's callers; the controls read the setup. */
  field: EditableField;
  setup: FieldSetup;
  update: (change: Partial<FieldSetup>) => void;
}

// The Setup tab of an info block (a PARAGRAPH question): the information type, its own fields, and the display options.
// The heading text and the FAQ main header are the question's label (General tab); the FAQ items are in info.faq.items.
export function InfoBlockFields({ setup, update }: InfoBlockFieldsProps) {
  const info = setup.info;
  // A paragraph with no information type (made in Oakportal) shows its label as the text; it keeps doing so until a type is chosen.
  const type = info.inputType ?? "";
  const isText = type === "info_text";
  const isImage = type === "info_image";
  const isLink = type === "info_url";
  const isFaq = type === "info_faq";
  const isHeading = type.startsWith("info_heading_");
  const setInfo = (change: Partial<FieldSetup["info"]>) => update({ info: { ...info, ...change } });

  return (
    <div className="stack">
      <Field label="Information type">
        <SelectInput
          value={type}
          options={type === "" ? [{ value: "", label: "Plain text" }, ...INFO_TYPE_OPTIONS] : INFO_TYPE_OPTIONS}
          onChange={(event) => event.target.value !== "" && setInfo({ inputType: event.target.value })}
        />
      </Field>
      {type === "" ? <p className="foot-note">This block shows its label as text. Choose an information type to use the editor.</p> : null}

      {isText ? (
        <div className="field">
          <span>Text</span>
          <HtmlOrSourceEditor key="info-text" label="Text" value={info.body} onChange={(html) => setInfo({ body: html })} minHeight={160} />
        </div>
      ) : null}

      {isImage ? (
        <>
          <Field label="Image address">
            <TextInput value={info.url} onChange={(event) => setInfo({ url: event.target.value })} />
          </Field>
          <Field label="Caption">
            <TextInput value={info.caption} onChange={(event) => setInfo({ caption: event.target.value })} />
          </Field>
        </>
      ) : null}

      {isLink ? (
        <>
          <Field label="Link address">
            <TextInput value={info.url} onChange={(event) => setInfo({ url: event.target.value })} />
          </Field>
          <Field label="Link text">
            <TextInput value={info.caption} onChange={(event) => setInfo({ caption: event.target.value })} />
          </Field>
        </>
      ) : null}

      {isHeading ? <p className="foot-note">Type the heading in the Heading text box above.</p> : null}

      {isFaq ? (
        <>
          <FaqItemsEditor
            items={info.faq.items}
            onItems={(items) => setInfo({ faq: { ...info.faq, items } })}
          />
          <FaqSettingsFields faq={info.faq} update={(change) => setInfo({ faq: { ...info.faq, ...change } })} />
        </>
      ) : null}

      {isText || isImage || isLink || isHeading ? (
        <>
          <SectionLabel>Display</SectionLabel>
          <TogglePill label="Show in the PDF" checked={info.showInPdf} onChange={(showInPdf) => setInfo({ showInPdf })} />
          <TogglePill label="Place inside the current card" checked={info.inlineCard} onChange={(inlineCard) => setInfo({ inlineCard })} />
          {isText || isLink || isHeading ? <TogglePill label="Plain style" checked={info.bare} onChange={(bare) => setInfo({ bare })} /> : null}
          <TogglePill
            label="Stop the form moving on"
            className="builder-warn-tint"
            checked={info.stopsProgress}
            onChange={(stopsProgress) => setInfo({ stopsProgress })}
          />
          <InfoTintPicker value={info.tint} onChange={(tint) => setInfo({ tint })} />
        </>
      ) : null}
    </div>
  );
}
