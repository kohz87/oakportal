import type { ActorType } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";

const ACTOR_TYPES: Record<Ctx["actor"], ActorType> = {
  person: "PERSON",
  agent: "AGENT",
  system: "SYSTEM",
};

export function auditActorType(actor: Ctx["actor"]): ActorType {
  return ACTOR_TYPES[actor];
}
