import { Card, ListRow } from "@/components/ui";
import type { WordComparison } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { untestedText } from "../_lib/untested-text";
import { wordsTitle } from "../_lib/words-title";

const LEFT_OUT = "Headers, footers and the numbers Word writes by itself are not compared.";

// Whether the Word template and the new one print the same words. A difference is the first thing the report shows, and conditions that were not
// tested are never passed off as the same.
export function WordsCard({ words }: { words: WordComparison }) {
  if (!words.ran) {
    return (
      <Card title={wordsTitle(words)} subtitle="Read the new template against the Word file before it is used.">
        <p role="note">{words.problem}</p>
      </Card>
    );
  }
  const times = words.cases === 1 ? "once" : words.cases + " times";
  const title = wordsTitle(words);
  const untested = untestedText(words);
  if (words.same) {
    const how = "Both were filled in with the same made-up answers, " + times + ", changing what the conditions test. ";
    return untested ? (
      <Card title={title} subtitle={how + "What was tested printed the same words. The file has too many conditions to try them all, so read the rest against the Word file. " + LEFT_OUT} />
    ) : (
      <Card title={title} subtitle={how + LEFT_OUT} />
    );
  }
  const said = (text: string) => (text ? "“" + text + "”" : "nothing");
  return (
    <Card title={title} subtitle={"Both were filled in with the same made-up answers, " + times + ". These places did not match." + (untested ? " " + untested + "." : "")}>
      <div className="list">
        {words.differences.map((one, index) => (
          <ListRow key={index} title={"Word prints " + said(one.word) + ". The new template prints " + said(one.oakportal) + "."} subtitle={one.when} />
        ))}
      </div>
    </Card>
  );
}
