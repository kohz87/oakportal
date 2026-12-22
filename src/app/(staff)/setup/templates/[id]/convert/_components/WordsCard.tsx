import { Card, ListRow } from "@/components/ui";
import type { WordComparison } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";

// Whether the Word template and the new one print the same words. A difference is the first thing the report shows.
export function WordsCard({ words }: { words: WordComparison }) {
  if (!words.ran) {
    return (
      <Card title="The words could not be compared" subtitle="Read the new template against the Word file before it is used.">
        <p role="note">{words.problem}</p>
      </Card>
    );
  }
  const times = words.cases === 1 ? "once" : words.cases + " times";
  if (words.same) return <Card title="Both print the same words" subtitle={"Both were filled in with the same made-up answers, " + times + ", changing what the conditions test. Headers and footers are not compared."} />;
  const said = (text: string) => (text ? "“" + text + "”" : "nothing");
  return (
    <Card title="The words differ" subtitle={"Both were filled in with the same made-up answers, " + times + ". These places did not match."}>
      <div className="list">
        {words.differences.map((one, index) => (
          <ListRow key={index} title={"Word prints " + said(one.word) + ". The new template prints " + said(one.oakportal) + "."} subtitle={one.when} />
        ))}
      </div>
    </Card>
  );
}
