import type { ReactNode } from "react";
import { useRouter } from "expo-router";
import type { Person, PullRequest, UserStats } from "@/lib/api-schema";
import { Byline } from "@/components/ui/Byline";
import { ListRow } from "@/components/ui/ListRow";
import { Text } from "@/components/ui/Text";

export function acceptanceText({ proposals_merged: mergedCount, proposals_closed: closedCount }: UserStats) {
  const decidedCount = mergedCount + closedCount;
  if (decidedCount === 0) return "まだ取り込み実績はありません";
  return `取り込まれた提案 ${mergedCount}/${decidedCount}件`;
}

type Proposer = Person & { stats?: UserStats };

function ProposerByline({ proposer }: { proposer: Proposer }) {
  return <Byline user={proposer}>{proposer.stats ? acceptanceText(proposer.stats) : null}</Byline>;
}

type ProposalRowProps = {
  proposal: Pick<PullRequest, "id" | "title">;
  proposer?: Proposer;
  children: ReactNode;
};

export function ProposalRow({ proposal, proposer, children }: ProposalRowProps) {
  const router = useRouter();
  return (
    <ListRow onPress={() => router.push(`/tabs/recipe/proposal/${proposal.id}`)}>
      <Text preset="itemTitle" numberOfLines={2}>
        {proposal.title}
      </Text>
      {proposer && <ProposerByline proposer={proposer} />}
      <Text preset="meta" numberOfLines={2}>
        {children}
      </Text>
    </ListRow>
  );
}
