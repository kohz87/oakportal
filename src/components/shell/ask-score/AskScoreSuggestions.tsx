export interface AskScoreSuggestionsProps {
  questions: readonly string[];
  onPick: (question: string) => void;
}

// Question chips: one tap asks the question.
export function AskScoreSuggestions({ questions, onPick }: AskScoreSuggestionsProps) {
  return (
    <div className="s-sug">
      {questions.map((question) => (
        <button key={question} type="button" onClick={() => onPick(question)}>
          {question}
        </button>
      ))}
    </div>
  );
}
