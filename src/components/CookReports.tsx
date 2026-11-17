import { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors } from "../theme";
import {
  closeIssue,
  createIssue,
  formatRelativeTime,
  getIssues,
  TASTE_LABEL,
  type Issue,
  type IssueSummary,
  type RecipeId,
  type Taste,
} from "../lib/api-recipe";
import { Avatar } from "./Avatar";
import { Badge, Chip, ChipRow } from "./Chip";
import { Button } from "./Button";
import { Section } from "./Section";

const TASTES: Taste[] = ["light", "right", "strong"];
type TasteKey = keyof typeof TASTE_LABEL;

function versionLabel(issue: Issue) {
  if (issue.is_latest) return "今の版で作りました";
  return issue.commit?.message ? `以前の版「${issue.commit.message}」で作りました` : "以前の版で作りました";
}

function summaryText(summary: IssueSummary, key: TasteKey) {
  return TASTES.filter((taste) => summary[key][taste] > 0)
    .map((taste) => `${TASTE_LABEL[key][taste]} ${summary[key][taste]}人`)
    .join("・");
}

function TastePicker({ kind, value, onChange }: { kind: TasteKey; value: Taste | null; onChange: (taste: Taste | null) => void }) {
  return (
    <ChipRow>
      {TASTES.map((taste) => (
        <Chip
          key={taste}
          label={TASTE_LABEL[kind][taste]}
          selected={value === taste}
          onPress={() => onChange(value === taste ? null : taste)}
        />
      ))}
    </ChipRow>
  );
}

type Props = {
  recipeId: RecipeId;
  servings: number | null;
  token: string | null;
  currentUserId: number | null;
  canEdit: boolean;
  onSignIn: () => void;
};

// 「作ってみた」: which version someone cooked and how it tasted, so the next proposal has a reason.
export function CookReports({ recipeId, servings, token, currentUserId, canEdit, onSignIn }: Props) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [summary, setSummary] = useState<IssueSummary | null>(null);
  const [saltiness, setSaltiness] = useState<Taste | null>(null);
  const [sweetness, setSweetness] = useState<Taste | null>(null);
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(() => {
    getIssues(recipeId, token)
      .then((res) => {
        setIssues(res.data.issues);
        setSummary(res.data.summary);
      })
      .catch(() => setMessage("報告を読み込めませんでした。"));
  }, [recipeId, token]);

  useEffect(load, [load]);

  async function handleSend() {
    if (!token) return onSignIn();
    if (!saltiness && !sweetness && !content.trim()) {
      setMessage("味を選ぶか、感想を書いてください。");
      return;
    }
    setIsSending(true);
    setMessage("");
    try {
      await createIssue(recipeId, { saltiness, sweetness, content: content.trim() || undefined, servings }, token);
      setSaltiness(null);
      setSweetness(null);
      setContent("");
      load();
    } catch {
      setMessage("送れませんでした。");
    } finally {
      setIsSending(false);
    }
  }

  async function handleClose(issue: Issue) {
    if (!token) return;
    try {
      await closeIssue(recipeId, issue.id, token);
      load();
    } catch {
      setMessage("対応済みにできませんでした。");
    }
  }

  return (
    <View style={styles.container}>
      {summary && summary.count > 0 ? (
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>今の版を作った {summary.count}人の感想</Text>
          {summaryText(summary, "saltiness") ? <Text style={styles.summaryText}>塩気: {summaryText(summary, "saltiness")}</Text> : null}
          {summaryText(summary, "sweetness") ? <Text style={styles.summaryText}>甘さ: {summaryText(summary, "sweetness")}</Text> : null}
        </View>
      ) : null}

      <Section title="作ってみた">
        <Text style={styles.hint}>今の版を作ってどうだったかを残すと、次の改良提案の根拠になります。</Text>
        <Text style={styles.label}>塩気</Text>
        <TastePicker kind="saltiness" value={saltiness} onChange={setSaltiness} />
        <Text style={styles.label}>甘さ</Text>
        <TastePicker kind="sweetness" value={sweetness} onChange={setSweetness} />
        <TextInput
          style={[styles.input, styles.multiline]}
          value={content}
          onChangeText={setContent}
          placeholder="感想（任意）: 例）煮詰めたらしょっぱくなった"
          placeholderTextColor={colors.outline}
          multiline
        />
        <Button label="報告する" onPress={handleSend} loading={isSending} style={styles.button} />
        {message ? <Text style={styles.hint}>{message}</Text> : null}
      </Section>

      <Section title="みんなの報告" count={issues.length} empty="まだ報告はありません。">
        {issues.map((issue) => (
          <View key={issue.id} style={styles.issue}>
            <View style={styles.issueHeader}>
              <Avatar user={issue.author} size={24} />
              <Text style={styles.author}>{issue.author.username}</Text>
              <Text style={styles.meta}>{formatRelativeTime(issue.created_at)}</Text>
              {issue.status === "closed" ? <Badge label="対応済み" tone="soft" /> : null}
            </View>
            <Text style={styles.meta}>
              {versionLabel(issue)}
              {issue.servings ? `（${issue.servings}人分）` : ""}
            </Text>
            <ChipRow>
              {issue.saltiness ? <Badge label={`塩気: ${TASTE_LABEL.saltiness[issue.saltiness]}`} /> : null}
              {issue.sweetness ? <Badge label={`甘さ: ${TASTE_LABEL.sweetness[issue.sweetness]}`} /> : null}
            </ChipRow>
            {issue.content ? <Text style={styles.body}>{issue.content}</Text> : null}
            {issue.status === "open" && (canEdit || issue.author.user_id === currentUserId) ? (
              <Button label="対応済みにする" variant="text" onPress={() => handleClose(issue)} style={styles.button} />
            ) : null}
          </View>
        ))}
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 28,
  },
  summary: {
    gap: 4,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerLow,
  },
  summaryTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.roastedBean,
  },
  summaryText: {
    fontSize: 14,
    color: colors.onSurface,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.onSurface,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  input: {
    minHeight: 42,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    color: colors.onSurface,
  },
  multiline: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  button: {
    alignSelf: "flex-start",
  },
  issue: {
    gap: 6,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  issueHeader: {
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
});
