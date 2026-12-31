import type { Person, UserStats } from "../../lib/api-schema";
import { Byline } from "../ui/Byline";

export function acceptanceText({ proposals_merged: mergedCount, proposals_closed: closedCount }: UserStats) {
  const decidedCount = mergedCount + closedCount;
  if (decidedCount === 0) return "まだ取り込み実績はありません";
  return `取り込まれた提案 ${mergedCount}/${decidedCount}件`;
}

export function ProposerByline({ proposer }: { proposer: Person & { stats?: UserStats } }) {
  return <Byline user={proposer}>{proposer.stats ? acceptanceText(proposer.stats) : null}</Byline>;
}
