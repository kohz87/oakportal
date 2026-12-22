import { Button, DateInput, Field, SelectInput } from "@/components/ui";

export interface RunsFilterFormProps {
  outcome: string;
  since: string;
}

const OUTCOMES = [
  { value: "all", label: "All outcomes" },
  { value: "done", label: "Done" },
  { value: "skipped", label: "Skipped" },
  { value: "attention", label: "Needs attention" },
  { value: "dismissed", label: "Dismissed" },
  { value: "running", label: "Running" },
];

// The run history's filters, as a plain GET form so the filtered page can be shared and reloaded.
export function RunsFilterForm({ outcome, since }: RunsFilterFormProps) {
  return (
    <form method="get" className="row-center" role="search" aria-label="Filter runs">
      <Field label="Outcome">
        <SelectInput name="outcome" defaultValue={outcome} options={OUTCOMES} />
      </Field>
      <Field label="From">
        <DateInput name="since" defaultValue={since} />
      </Field>
      <Button type="submit">Show runs</Button>
    </form>
  );
}
