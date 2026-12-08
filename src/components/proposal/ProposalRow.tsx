import { useRouter } from "expo-router";
import { formatRelativeTime } from "../../lib/api-recipe";
import { PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../lib/api-pull-request";
import { ListRow } from "../ui/ListRow";
import { ProposerSummary } from "./ProposerSummary";

type Props = {
  pullRequest: PullRequest;
  shouldShowProposer: boolean;
};

export function ProposalRow({ pullRequest, shouldShowProposer }: Props) {
  const router = useRouter();
  return (
    <ListRow
      title={pullRequest.title}
      meta={`「${pullRequest.target_title ?? "非公開のレシピ"}」へ ・ ${PULL_REQUEST_STATUS_LABEL[pullRequest.status]} ・ ${formatRelativeTime(pullRequest.created_at)}`}
      onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}
    >
      {shouldShowProposer ? <ProposerSummary proposer={pullRequest.proposer} isCompact /> : null}
    </ListRow>
  );
}
