import { Text } from "react-native";
import { useRouter } from "expo-router";
import { textStyles } from "../../theme";
import { formatRelativeTime } from "../../lib/api-recipe";
import { PULL_REQUEST_STATUS_LABEL, type PullRequest } from "../../lib/api-pull-request";
import { ListRow } from "../ui/ListRow";
import { ProposerByline } from "./ProposerSummary";

type Props = {
  pullRequest: PullRequest;
  shouldShowProposer: boolean;
};

export function ProposalRow({ pullRequest, shouldShowProposer }: Props) {
  const router = useRouter();
  return (
    <ListRow onPress={() => router.push(`/tabs/recipe/proposal/${pullRequest.id}`)}>
      <Text style={textStyles.itemTitle} numberOfLines={2}>
        {pullRequest.title}
      </Text>
      {shouldShowProposer && <ProposerByline proposer={pullRequest.proposer} />}
      <Text style={textStyles.meta} numberOfLines={2}>
        「{pullRequest.target_title ?? "非公開のレシピ"}」へ ・ {PULL_REQUEST_STATUS_LABEL[pullRequest.status]} ・ {formatRelativeTime(pullRequest.created_at)}
      </Text>
    </ListRow>
  );
}
