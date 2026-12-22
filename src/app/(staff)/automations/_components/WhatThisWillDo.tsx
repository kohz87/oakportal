import { Card } from "@/components/ui";

export interface WhatThisWillDoProps {
  sentences: string[];
}

// The side panel: one plain sentence per part of the automation, from what is on screen. It always ends with the no-client line.
export function WhatThisWillDo({ sentences }: WhatThisWillDoProps) {
  return (
    <Card title="What this will do">
      <ul className="list">
        {sentences.map((sentence, index) => (
          <li key={index}>{sentence}</li>
        ))}
      </ul>
    </Card>
  );
}
