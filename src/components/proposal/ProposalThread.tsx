import { StyleSheet, Text, View } from "react-native";
import { toast } from "sonner-native";
import { FormTextField } from "../form/FormTextField";
import { FormScope } from "../form/FormScope";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { formatRelativeTime } from "../../lib/api-recipe";
import { errorReason } from "../../lib/api";
import { postPullRequestComment, type ProposalThreadEntry } from "../../lib/api-pull-request";
import { proposalCommentSchema } from "../../lib/form-schemas";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";

type Props = {
  pullRequestId: number;
  // Comments and the proposer's later edits, oldest first, as the proposal detail returns them.
  entries: ProposalThreadEntry[];
  accessToken: string | null;
  canComment: boolean;
  onCommentPosted: () => void;
};

export function ProposalThread({ pullRequestId, entries, accessToken, canComment, onCommentPosted }: Props) {
  const commentForm = useValidatedForm(proposalCommentSchema, { body: "" });


  const sendComment = commentForm.submitWith(async ({ body }) => {
    if (!accessToken) return;
    try {
      await postPullRequestComment(pullRequestId, body.trim(), accessToken);
      commentForm.reset();
      onCommentPosted();
    } catch (error) {
      toast.error("コメントを送れませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <Section title="やり取り" emptyMessage="まだやり取りはありません">
      {entries.map((entry) =>
        entry.kind === "comment" ? (
          <View key={`c${entry.comment.id}`} style={styles.comment}>
            <View style={styles.header}>
              <Avatar user={entry.comment.author} size={22} />
              <Text style={styles.author}>{entry.comment.author.username}</Text>
              <Text style={styles.meta}>{formatRelativeTime(entry.occurred_at)}</Text>
            </View>
            <Text style={styles.body}>{entry.comment.body}</Text>
          </View>
        ) : (
          <View key={`u${entry.commit.sha}`} style={styles.update}>
            <MaterialIcons name="edit-note" size={18} color={colors.mutedForest} />
            <Text style={styles.updateText}>
              {entry.commit.author.username ?? "提案者"}さんがアレンジを更新: {entry.commit.message}
            </Text>
            <Text style={styles.meta}>{formatRelativeTime(entry.occurred_at)}</Text>
          </View>
        )
      )}
      {canComment ? (
        <FormScope form={commentForm}>
          <FormTextField name="body" placeholder="例）砂糖はそのままにしてくれたら取り込みます" multiline />
          <Button label="コメントする" onPress={sendComment} isLoading={commentForm.isSubmitting} style={styles.button} />
        </FormScope>
      ) : (
        <Text style={styles.meta}>コメントするにはログインしてください。</Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  comment: {
    gap: 4,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainerLow,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  author: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  meta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurface,
  },
  update: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    paddingHorizontal: 4,
  },
  updateText: {
    flexShrink: 1,
    fontSize: 13,
    color: colors.mutedForest,
  },
  button: {
    alignSelf: "flex-start",
  },
});
