"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, ButtonLink } from "@/components/ui";
import { listAskScoreAction } from "@/app/(staff)/_score/actions/list-ask-score-action";
import type { AskScoreList, AskScoreTurn } from "@/lib/score/ask-score-turn";
import { AskScoreMessages } from "./AskScoreMessages";
import { AskScoreQuestionForm } from "./AskScoreQuestionForm";
import { AskScoreSuggestions } from "./AskScoreSuggestions";
import { askScoreSuggestions } from "./ask-score-suggestions";
import { ASK_SCORE_TIMING } from "./ask-score-timing";
import { askScoreReloadOnReveal } from "./ask-score-reload-on-reveal";
import { askScoreWatchOver } from "./ask-score-watch-over";
import { scheduleAskScorePoll } from "./schedule-ask-score-poll";
import { useAskScoreScrollLatest } from "./use-ask-score-scroll-latest";

export interface AskScoreConnectedProps {
  path: string;
  title: string;
  companyId?: string;
  /** ScoreConnection.baseUrl, when Score is connected. */
  scoreBaseUrl: string | null;
  /** Goes up by one each time Clear finishes; the window then loads again and shows no questions. */
  clears?: number;
  /** The window is minimised: it stops polling, and loads again and scrolls to the newest question when it comes back. */
  hidden?: boolean;
  /** The person has saved conversations; the "Earlier questions" link shows then, or whenever the window lists a question. */
  hasEarlierQuestions?: boolean;
}

// The connected Ask Score window: the intro until the first question, the person's questions with Score's answer under
// each (or a status line until it answers), the question chips, and the question box. Questions load when the window
// opens, after each send, on Refresh, and while a recent question is unanswered (every 4 s at first, then every 10 s,
// paused while the tab is hidden). Watching stops 15 minutes after the window opened or the newest send. A failed load is
// retried after 4, 8, 16 and 30 s; the fifth in a row stops it and says so, and only a load that works starts it again.
export function AskScoreConnected({ path, title, companyId, scoreBaseUrl, clears = 0, hidden = false, hasEarlierQuestions = true }: AskScoreConnectedProps) {
  const [turns, setTurns] = useState<AskScoreTurn[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  // Loads that failed in a row (a rejected call counts like a null answer); a load that works sets it back to 0.
  const [failures, setFailures] = useState(0);
  // Server time as of the last load, one value for every row, so the stale check needs no timer of its own.
  const [now, setNow] = useState(() => new Date());
  // The server's clock at the last load and the local time then: server time between loads is the former plus the
  // time passed here since, a duration, so a wrong clock in the browser changes no question's age.
  const clock = useRef({ server: Date.now(), local: Date.now() });
  // When the window opened or the newest question was sent: the 15 minute watch is counted from here.
  const watchStart = useRef(Date.now());
  // True once the 15 minutes are used up (set by the planner, so it agrees with it to the millisecond). Open questions then say
  // "Still open in Score" instead of "Thinking", because nothing reloads them any more. A new send starts the watch again.
  const [watchOver, setWatchOver] = useState(false);
  // Set at once when a load starts. The effect below cancels its timer only after React commits refreshing, and a timer or
  // visibilitychange firing in that gap is stopped by this flag.
  const inFlight = useRef(false);
  // Only the newest load may set the turns, so a slow older response cannot overwrite a newer one.
  const latest = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const retryRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useAskScoreScrollLatest(bodyRef, turns, hidden);
  const hiddenRef = useRef(hidden);
  const wasHidden = useRef(hidden);

  const serverNow = useCallback(() => new Date(clock.current.server + (Date.now() - clock.current.local)), []);

  const refresh = useCallback(async () => {
    const mine = ++latest.current;
    setRefreshing(true);
    inFlight.current = true;
    let loaded: AskScoreList | null = null;
    // A load that has not answered in 15 s counts as failed, so Refresh is never left disabled waiting for it.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), ASK_SCORE_TIMING.loadTimeoutMs);
    });
    try {
      loaded = await Promise.race([listAskScoreAction(), timedOut]);
    } catch {
      // Offline, a dropped connection or a redeploy: the same as a failed load.
    } finally {
      clearTimeout(timer);
    }
    // A newer load owns the state and the flags; this one's result, good or bad, is dropped.
    if (mine !== latest.current) return;
    if (loaded) {
      clock.current = { server: new Date(loaded.now).getTime(), local: Date.now() };
      setTurns(loaded.turns);
      setFailures(0);
    } else {
      // Past the 15 minute watch no retry is planned, so one failure is already the final one and says so.
      const watched = Date.now() - watchStart.current;
      setFailures((n) => (watched >= ASK_SCORE_TIMING.staleMs ? ASK_SCORE_TIMING.maxFailures : n + 1));
    }
    setNow(serverNow());
    inFlight.current = false;
    setRefreshing(false);
  }, [serverNow]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Minimised: stop polling. Shown again: questions may have been answered meanwhile, so load now and count the watch from here.
  useEffect(() => {
    hiddenRef.current = hidden;
    if (askScoreReloadOnReveal(wasHidden.current, hidden)) {
      watchStart.current = Date.now();
      setWatchOver(false);
      void refresh();
    }
    wasHidden.current = hidden;
  }, [hidden, refresh]);

  // Clear hides the questions on the server; drop them here at once, then load again to agree with it.
  const clearsSeen = useRef(clears);
  useEffect(() => {
    if (clears === clearsSeen.current) return;
    clearsSeen.current = clears;
    setTurns([]);
    void refresh();
  }, [clears, refresh]);

  // Plans the next reload once the current one is done. A load ending changes refreshing, which plans again.
  useEffect(() => {
    if (refreshing) return;
    if (askScoreWatchOver(Date.now() - watchStart.current, 0)) setWatchOver(true);
    return scheduleAskScorePoll({
      turns,
      failures,
      now: serverNow,
      watchedMs: () => Date.now() - watchStart.current,
      isHidden: () => document.visibilityState === "hidden" || hiddenRef.current,
      load: () => {
        if (!inFlight.current) void refresh();
      },
      target: document,
    });
  }, [turns, refreshing, failures, refresh, serverNow]);

  function pick(question: string) {
    // A send still in flight (the form marks itself) ignores another chip tap, so one tap asks one question.
    if (!textRef.current || formRef.current?.dataset.pending === "true") return;
    textRef.current.value = question;
    formRef.current?.requestSubmit();
  }

  // Sends a question that did not reach Score again: the text comes back from its row, and the form tells the server which
  // row it is, so the question stays one row in the list.
  function retry(turn: AskScoreTurn) {
    if (!textRef.current || !retryRef.current || formRef.current?.dataset.pending === "true") return;
    textRef.current.value = turn.question;
    retryRef.current.value = turn.id;
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <div className="sp-body" ref={bodyRef}>
        {turns.length === 0 ? (
          <div className="s-intro">
            <b>Ask about anything in Oakportal</b>
            <span>
              Score answers with the access of the person who connected it, which can include records you can&apos;t open. Drafts that
              change records come back to the intake inbox for approval.
            </span>
          </div>
        ) : null}
        {turns.length > 0 || failures >= ASK_SCORE_TIMING.maxFailures ? (
          <div className="ask-refresh">
            {failures >= ASK_SCORE_TIMING.maxFailures ? (
              <span className="s" role="alert">
                Couldn&apos;t check for answers. Check again to try once more.
              </span>
            ) : null}
            <Button type="button" variant="ghost" size="sm" disabled={refreshing} onClick={() => void refresh()} title="Check whether Score has answered your questions">
              {refreshing ? "Checking…" : "Check for answers"}
            </Button>
          </div>
        ) : null}
        <AskScoreMessages turns={turns} scoreUrl={scoreBaseUrl} now={now} watchOver={watchOver || failures >= ASK_SCORE_TIMING.maxFailures} onRetry={retry} />
        <AskScoreSuggestions questions={askScoreSuggestions(path, companyId)} onPick={pick} />
        {hasEarlierQuestions || turns.length > 0 ? (
          <ButtonLink href="/score/questions" variant="ghost" size="sm" className="ask-earlier">
            Earlier questions
          </ButtonLink>
        ) : null}
      </div>
      <div className="sp-in">
        <AskScoreQuestionForm
          path={path}
          title={title}
          companyId={companyId}
          placeholder={"Ask Score about " + (companyId ? "this client" : "anything") + "…"}
          formRef={formRef}
          textRef={textRef}
          retryRef={retryRef}
          onAsked={() => {
            watchStart.current = Date.now();
            setWatchOver(false);
            void refresh();
          }}
        />
      </div>
    </>
  );
}
