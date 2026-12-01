// "1 stage" or "3 stages".
export function stageCountText(count: number): string {
  return String(count) + (count === 1 ? " stage" : " stages");
}
