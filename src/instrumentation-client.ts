import { numberHistory } from "@/components/ui/number-history";
import { tellBackFirst } from "@/components/ui/tell-back-first";

// Next.js runs this in the browser before the app starts, and so before its own listeners.
numberHistory();
tellBackFirst();
