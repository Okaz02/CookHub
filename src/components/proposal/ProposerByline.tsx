import type { Proposer } from "../../lib/api-pull-request";
import type { UserStats } from "../../lib/api-user";
import { Byline } from "../ui/Byline";

export function acceptanceText({ proposals_merged: mergedCount, proposals_closed: closedCount }: UserStats) {
  const decidedCount = mergedCount + closedCount;
  if (decidedCount === 0) return "まだ取り込み実績はありません";
  return `取り込まれた提案 ${mergedCount}/${decidedCount}件`;
}

export function ProposerByline({ proposer }: { proposer: Proposer }) {
  return <Byline user={proposer}>{proposer.stats ? acceptanceText(proposer.stats) : null}</Byline>;
}
