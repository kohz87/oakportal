import { createContext } from "react";

// The width budget (px) the answer's tables may use, set by the window while it is maximised. Undefined means the normal
// 400px window, where markdownTableFits keeps its own budget.
export const AskScoreBudgetContext = createContext<number | undefined>(undefined);
