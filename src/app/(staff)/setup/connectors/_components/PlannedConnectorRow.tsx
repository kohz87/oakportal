import { Pill } from "@/components/ui";

export interface PlannedConnectorRowProps {
  name: string;
}

// A planned accounting provider. It has no settings yet and cannot be tested.
export function PlannedConnectorRow({ name }: PlannedConnectorRowProps) {
  return (
    <tr>
      <td data-l="Provider">
        <b>{name}</b>
      </td>
      <td data-l="Scope">
        <Pill tone="blue">Workspace</Pill>
      </td>
      <td data-l="Status">
        <Pill tone="grey">Planned</Pill>
      </td>
      <td data-l="Calls" className="num">0</td>
      <td data-l="Last used">Never</td>
      <td data-l="Test">Not yet</td>
      <td data-l="Actions" />
    </tr>
  );
}
