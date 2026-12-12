import { Card } from "@/components/ui";

// What to check before sending that does not stop it (text that cannot be printed). Nothing when there is nothing to check.
export function SendWarningsCard({ warnings }: { warnings: string[] }) {
  if (warnings.length === 0) return null;
  return (
    <Card title="Check before sending" subtitle="You can still send">
      <ul className="list esg-bare-list">
        {warnings.map((warning, index) => (
          <li key={index} className="li esg-amber">
            {warning}
          </li>
        ))}
      </ul>
    </Card>
  );
}
