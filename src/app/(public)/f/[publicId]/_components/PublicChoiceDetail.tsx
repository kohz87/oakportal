import { TextArea } from "@/components/ui";
import { detailInputName } from "@/server/forms/public/detail-input-name";

export interface PublicChoiceDetailProps {
  field: { key: string };
  optionIndex: number;
  childIndex?: number;
  option: { other: { label: string; placeholder: string | null } | null };
  text: string;
}

// The Other box of a choice. It is shown by CSS only while its option is ticked, so a person without script can still type into it.
export function PublicChoiceDetail({ field, optionIndex, childIndex, option, text }: PublicChoiceDetailProps) {
  const label = option.other?.label ?? "Please specify";
  return (
    <div className="pub-opt-detail">
      <label className="pub-opt-detail-field">
        <span className="pub-opt-detail-label">{label}</span>
        <TextArea
          name={detailInputName(field.key, optionIndex, childIndex)}
          placeholder={option.other?.placeholder ?? label}
          defaultValue={text}
          rows={3}
          maxLength={5000}
        />
      </label>
    </div>
  );
}
