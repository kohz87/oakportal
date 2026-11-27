import { AskScoreAskedNote } from "./AskScoreAskedNote";

export interface AskScoreMessagesProps {
  asked: readonly string[];
  scoreUrl: string | null;
}

// The questions sent in this window, each with Score's note under it.
export function AskScoreMessages({ asked, scoreUrl }: AskScoreMessagesProps) {
  return (
    <>
      {asked.map((question, index) => (
        <div key={index} className="ask-turn">
          <div className="cm me">{question}</div>
          <AskScoreAskedNote scoreUrl={scoreUrl} />
        </div>
      ))}
    </>
  );
}
