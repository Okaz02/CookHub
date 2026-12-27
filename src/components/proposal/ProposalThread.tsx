import { StyleSheet, Text, View } from "react-native";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { TextField } from "../ui/TextField";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles, spacing, iconSize } from "../../theme";
import { formatRelativeTime } from "../../lib/api-recipe";
import { errorReason } from "../../lib/api";
import { postPullRequestComment, type ProposalThreadEntry } from "../../lib/api-pull-request";
import { proposalCommentSchema } from "../../lib/form-schemas";
import { useValidatedForm } from "../../hooks/useValidatedForm";
import { Byline } from "../ui/Byline";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";
import { Card } from "../ui/Card";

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
    <Section title="やり取り">
      {entries.map((entry) =>
        entry.kind === "comment" ? (
          <Card key={`c${entry.comment.id}`}>
            <View style={styles.comment}>
              <Byline user={entry.comment.author}>{formatRelativeTime(entry.occurred_at)}</Byline>
              <Text style={styles.body}>{entry.comment.body}</Text>
            </View>
          </Card>
        ) : (
          <View key={`u${entry.commit.sha}`} style={styles.update}>
            <MaterialIcons name="edit-note" size={iconSize.sm} color={colors.mutedForest} />
            <Text style={styles.updateText}>
              {entry.commit.author.username ?? "提案者"}さんがアレンジを更新: {entry.commit.message}
            </Text>
            <Text style={styles.meta}>{formatRelativeTime(entry.occurred_at)}</Text>
          </View>
        )
      )}
      {canComment ? (
        <FormProvider {...commentForm}>
          <TextField name="body" placeholder="例）砂糖はそのままにしてくれたら取り込みます" multiline />
          <Button label="コメントする" onPress={sendComment} isLoading={commentForm.isSubmitting} style={styles.button} />
        </FormProvider>
      ) : (
        <Text style={styles.meta}>コメントするにはログインしてください。</Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  meta: textStyles.meta,
  body: textStyles.body,
  update: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
  },
  updateText: {
    ...textStyles.meta,
    flexShrink: 1,
    color: colors.mutedForest,
  },
  button: {
    alignSelf: "flex-start",
  },
  comment: {
    gap: spacing.xs,
  },
});
