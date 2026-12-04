import { useRouter } from "expo-router";
import { formatRelativeTime } from "../../lib/api-recipe";
import { PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../lib/api-pull-request";
import { ListRow } from "../ui/ListRow";
import { ProposerSummary } from "./ProposerSummary";

type Props = {
  pullRequest: PullRequest;
  showProposer: boolean;
};

export function ProposalRow({ pullRequest, showProposer }: Props) {
  const router = useRouter();
  return (
    <ListRow
      title={pullRequest.title}
      meta={`「${pullRequest.target_title ?? "非公開のレシピ"}」へ ・ ${PULL_REQUEST_STATUS_LABEL[pullRequest.status]} ・ ${formatRelativeTime(pullRequest.created_at)}`}
      onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}
    >
      {showProposer ? <ProposerSummary proposer={pullRequest.proposer} compact /> : null}
    </ListRow>
  );
}
