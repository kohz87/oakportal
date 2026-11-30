// One question asked in the Ask Score window, with Score's answer once it has posted one (plain text).
export interface AskScoreTurn {
  id: string;
  question: string;
  answer: string | null;
  answeredAt: Date | null;
  createdAt: Date;
}
