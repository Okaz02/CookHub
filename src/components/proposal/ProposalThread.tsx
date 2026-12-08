import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TextField } from "../ui/TextField";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import { formatRelativeTime } from "../../lib/api-recipe";
import { postPullRequestComment, fetchPullRequestComments, type PullRequestComment } from "../../lib/api-pull-request";
import type { Commit } from "../../lib/api-recipe";
import { Avatar } from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Section } from "../ui/Section";

type Entry = { kind: "comment"; at: string; comment: PullRequestComment } | { kind: "update"; at: string; commit: Commit };

// Comments and the proposer's later edits in time order, so "change this part" and the change read together.
function timeline(comments: PullRequestComment[], updates: Commit[]): Entry[] {
  return [
    ...comments.map((comment): Entry => ({ kind: "comment", at: comment.created_at, comment })),
    ...updates.map((commit): Entry => ({ kind: "update", at: commit.date, commit })),
  ].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
}

type Props = {
  pullRequestId: number;
  token: string | null;
  canComment: boolean;
};

export function ProposalThread({ pullRequestId, token, canComment }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [body, setBody] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    fetchPullRequestComments(pullRequestId, token)
      .then((res) => setEntries(timeline(res.data.comments, res.data.updates)))
      .catch(() => setMessage("やり取りを読み込めませんでした。"));
  }, [pullRequestId, token]);

  useEffect(load, [load]);

  async function handleSend() {
    if (!token || !body.trim()) return;
    setIsSending(true);
    setMessage("");
    try {
      await postPullRequestComment(pullRequestId, body.trim(), token);
      setBody("");
      load();
    } catch {
      setMessage("送れませんでした。");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Section title="やり取り" emptyMessage="まだやり取りはありません">
      {entries.map((entry) =>
        entry.kind === "comment" ? (
          <View key={`c${entry.comment.id}`} style={styles.comment}>
            <View style={styles.header}>
              <Avatar user={entry.comment.author} size={22} />
              <Text style={styles.author}>{entry.comment.author.username}</Text>
              <Text style={styles.meta}>{formatRelativeTime(entry.at)}</Text>
            </View>
            <Text style={styles.body}>{entry.comment.body}</Text>
          </View>
        ) : (
          <View key={`u${entry.commit.sha}`} style={styles.update}>
            <MaterialIcons name="edit-note" size={18} color={colors.mutedForest} />
            <Text style={styles.updateText}>
              {entry.commit.author.username ?? "提案者"}さんがアレンジを更新: {entry.commit.message}
            </Text>
            <Text style={styles.meta}>{formatRelativeTime(entry.at)}</Text>
          </View>
        )
      )}
      {canComment ? (
        <>
          <TextField
            value={body}
            onChangeText={setBody}
            placeholder="例）砂糖はそのままにしてくれたら取り込みます"
            multiline
          />
          <Button label="コメントする" onPress={handleSend} isLoading={isSending} disabled={!body.trim()} style={styles.button} />
        </>
      ) : (
        <Text style={styles.meta}>コメントするにはログインしてください。</Text>
      )}
      {message ? <Text style={styles.meta}>{message}</Text> : null}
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
