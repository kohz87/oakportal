import { Suspense } from "react";
import type { HomeItem } from "@/server/home/home-item";
import { HomeJobScoreTag } from "./HomeJobScoreTag";
import { HomeScoreTag } from "./HomeScoreTag";

// The Score tag of a row, if it has one: at once for a draft of Score, and for a job once Score has been asked whether it still has it.
export function HomeItemScoreTag({ item, connected }: { item: HomeItem; connected: boolean }) {
  if (!connected) return null;
  if (item.scoreDrafted) return <HomeScoreTag />;
  if (!item.scoreJob) return null;
  return (
    <Suspense key={item.scoreJob.id} fallback={null}>
      <HomeJobScoreTag job={item.scoreJob} />
    </Suspense>
  );
}
