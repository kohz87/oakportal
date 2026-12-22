import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { effectKeyFor } from "./effect-key";
import { idForEffect } from "./id-for-effect";
import { isTakeableStep, type StepLease } from "./is-takeable-step";
import { stepClaimFields } from "./step-claim-fields";
import { stepFailureOutcome } from "./step-failure-outcome";
import { AUTOMATION_LEASE_MS, STEP_MAX_ATTEMPTS } from "./automation-run-constants";

// The state of one step run and the effect store it writes to. Workers act on the pure transition functions the runner uses (isTakeableStep,
// stepClaimFields, stepFailureOutcome). The effect store is keyed by idForEffect, the way a real outside service is keyed.
type Op =
  | { kind: "claim"; worker: "a" | "b" }
  | { kind: "effect"; worker: "a" | "b" }
  | { kind: "crash"; worker: "a" | "b" }
  | { kind: "record"; worker: "a" | "b"; success: boolean }
  | { kind: "expire" }
  | { kind: "tick"; ms: number };

const WORKERS = ["a", "b"] as const;
const START = new Date("2026-12-21T00:00:00Z").getTime();
const EFFECT_KEY = effectKeyFor("ws_ZZ_UX_TEST", "run_ZZ_STATE", 1);

interface World {
  now: number;
  row: StepLease & { status: string; claimToken: string | null };
  held: Record<"a" | "b", string | null>;
  // When each worker's own lease runs out, as that worker knows it.
  until: Record<"a" | "b", number>;
  effects: Map<string, number>;
  created: number;
  performed: boolean;
  claims: number;
}

function start(): World {
  return {
    now: START,
    row: { status: "PENDING", attempts: 0, availableAt: new Date(START), leaseExpiresAt: null, claimToken: null },
    held: { a: null, b: null },
    until: { a: 0, b: 0 },
    effects: new Map(),
    created: 0,
    performed: false,
    claims: 0,
  };
}

// Applies one operation. Returns nothing: the world is changed in place, as the database rows are.
function apply(world: World, op: Op): void {
  const now = new Date(world.now);
  if (op.kind === "tick") {
    world.now += op.ms;
  } else if (op.kind === "expire") {
    world.now += AUTOMATION_LEASE_MS + 1;
  } else if (op.kind === "claim") {
    if (!isTakeableStep(world.row, now)) return;
    world.claims += 1;
    const token = op.worker + "-" + world.claims;
    world.row = { ...world.row, ...stepClaimFields(now, token), attempts: world.row.attempts + 1 };
    world.held[op.worker] = token;
    world.until[op.worker] = now.getTime() + AUTOMATION_LEASE_MS;
  } else if (op.kind === "effect") {
    if (world.held[op.worker] === null) return;
    // The id is derived on every call, as the adapters do: a worker that ran late derives the same id and finds the effect already there.
    const id = idForEffect(EFFECT_KEY, "effect");
    const before = world.effects.get(id) ?? 0;
    if (before === 0) world.created += 1;
    world.effects.set(id, before + 1);
    world.performed = true;
  } else if (op.kind === "crash") {
    world.held[op.worker] = null;
  } else if (op.kind === "record") {
    const token = world.held[op.worker];
    if (token === null || world.row.claimToken !== token || world.row.status !== "PROCESSING") return;
    if (op.success) {
      world.row = { ...world.row, status: "SUCCEEDED", claimToken: null, leaseExpiresAt: null };
    } else {
      const outcome = stepFailureOutcome({ attempts: world.row.attempts, permanent: false, now });
      world.row = { ...world.row, status: outcome.status, availableAt: outcome.availableAt, claimToken: null, leaseExpiresAt: null };
    }
    world.held[op.worker] = null;
  }
}

const opArbitrary: fc.Arbitrary<Op> = fc.oneof(
  fc.record({ kind: fc.constant("claim" as const), worker: fc.constantFrom(...WORKERS) }),
  fc.record({ kind: fc.constant("effect" as const), worker: fc.constantFrom(...WORKERS) }),
  fc.record({ kind: fc.constant("crash" as const), worker: fc.constantFrom(...WORKERS) }),
  fc.record({ kind: fc.constant("record" as const), worker: fc.constantFrom(...WORKERS), success: fc.boolean() }),
  fc.record({ kind: fc.constant("expire" as const) }),
  fc.record({ kind: fc.constant("tick" as const), ms: fc.integer({ min: 0, max: 30 * 60 * 1000 }) }),
);

// The workers that hold the step and whose lease has not run out: only one of them may, or two would run the effect side by side.
function liveClaims(world: World): number {
  return WORKERS.filter((worker) => world.held[worker] !== null && world.until[worker] >= world.now).length;
}

// Enough passes to finish any step that can still be finished: expire the lease, claim, act and record success, repeated.
function finishPasses(world: World): void {
  for (let pass = 0; pass < STEP_MAX_ATTEMPTS + 2; pass += 1) {
    apply(world, { kind: "expire" });
    apply(world, { kind: "claim", worker: "a" });
    apply(world, { kind: "effect", worker: "a" });
    apply(world, { kind: "record", worker: "a", success: true });
  }
}

describe("automation step runs: one live claim and one effect (property)", () => {
  it("never makes more than one effect for one step, whatever the workers do", () => {
    fc.assert(
      fc.property(fc.array(opArbitrary, { maxLength: 40 }), (ops) => {
        const world = start();
        for (const op of ops) {
          apply(world, op);
          expect(liveClaims(world)).toBeLessThanOrEqual(1);
          expect(world.effects.size).toBeLessThanOrEqual(1);
          expect(world.created).toBeLessThanOrEqual(1);
        }
        finishPasses(world);
        expect(world.created).toBe(world.performed ? 1 : 0);
        expect(world.effects.size).toBe(world.performed ? 1 : 0);
      }),
    );
  });

  it("finishes with exactly one effect when nothing fails or crashes", () => {
    fc.assert(
      fc.property(fc.array(fc.constantFrom<Op>({ kind: "tick", ms: 0 }, { kind: "expire" }), { maxLength: 6 }), (ops) => {
        const world = start();
        for (const op of ops) apply(world, op);
        apply(world, { kind: "claim", worker: "a" });
        apply(world, { kind: "effect", worker: "a" });
        apply(world, { kind: "crash", worker: "a" });
        // The first worker died after the effect and before recording. A second worker takes the lease over and finishes.
        finishPasses(world);
        expect(world.row.status).toBe("SUCCEEDED");
        expect(world.effects.size).toBe(1);
        expect(world.created).toBe(1);
      }),
    );
  });

  it("a second worker never takes a step that is claimed and leased", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: AUTOMATION_LEASE_MS - 1 }), (ms) => {
        const world = start();
        apply(world, { kind: "claim", worker: "a" });
        world.now += ms;
        const before = world.row.claimToken;
        apply(world, { kind: "claim", worker: "b" });
        expect(world.row.claimToken).toBe(before);
      }),
    );
  });
});
