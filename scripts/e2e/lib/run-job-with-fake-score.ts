import { createServer } from "node:http";
import { automationsRunJob } from "../../../src/lib/jobs/jobs/automations-run";
import { assertNoRealScoreCall } from "./assert-no-real-score-call";
import { FAKE_SCORE_PORT } from "./fake-score-address";

// Runs the automations job once with a made-up Score listening on this machine, and says how many calls it took. Score calls do not go
// through fetch, so a replaced fetch would not catch them.
export async function runJobWithFakeScore(): Promise<void> {
  await assertNoRealScoreCall();
  let calls = 0;
  const score = createServer((request, response) => {
    request.resume();
    request.on("end", () => {
      calls += 1;
      response.writeHead(200, { "content-type": "application/json" });
      response.end(JSON.stringify({ ok: true, jobId: "zz-e2e-job-" + calls }));
    });
  });
  await new Promise<void>((resolve, reject) => score.once("error", reject).listen(FAKE_SCORE_PORT, "127.0.0.1", resolve));
  process.env.SCORE_LOCAL_PORTS = String(FAKE_SCORE_PORT);
  try {
    const quiet = () => undefined;
    console.log(await automationsRunJob({ runId: "e2e", log: { debug: quiet, info: quiet, warn: console.warn, error: console.error } }));
    console.log("Made-up Score calls: " + calls);
  } finally {
    score.close();
  }
}
