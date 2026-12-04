import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";
import { formatRelativeTime, getRecipeCommit, getRecipeCommits, type Commit, type RecipeContent, type RecipeId } from "../../lib/api-recipe";
import { confirmAction } from "../../lib/confirm";
import { Button } from "../ui/Button";
import { ListRow } from "../ui/ListRow";
import { formStyles } from "./formStyles";

const SHOWN = 5;

type Props = {
  recipeId: RecipeId;
  token: string;
  // Puts the version's content into the form; nothing is saved until the form is.
  onLoad: (content: RecipeContent, commit: Commit) => void;
};

// Earlier versions to start this edit from. The newest one is what the form already holds.
export function VersionPicker({ recipeId, token, onLoad }: Props) {
  const [commits, setCommits] = useState<Commit[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [loadingSha, setLoadingSha] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    getRecipeCommits(recipeId, token)
      .then((res) => !cancelled && setCommits(res.data.slice(1)))
      .catch(() => !cancelled && setCommits([]));
    return () => {
      cancelled = true;
    };
  }, [recipeId, token]);

  async function load(commit: Commit) {
    if (!(await confirmAction("この版を読み込みますか？", "今の入力はこの版の内容に置き換わります。保存するまでレシピは変わりません。", "読み込む", false))) return;
    setLoadingSha(commit.sha);
    setMessage("");
    try {
      const res = await getRecipeCommit(recipeId, commit.sha, token);
      if (res.data.snapshot) onLoad(res.data.snapshot, commit);
      else setMessage("この版の内容が見つかりませんでした。");
    } catch {
      setMessage("この版を読み込めませんでした。");
    } finally {
      setLoadingSha(null);
    }
  }

  if (commits === null) return <ActivityIndicator color={colors.roastedBean} />;
  if (commits.length === 0) return null;
  const shown = showAll ? commits : commits.slice(0, SHOWN);

  return (
    <View style={formStyles.field}>
      <Text style={formStyles.label}>以前の版から直す</Text>
      {shown.map((commit) => (
        <ListRow
          key={commit.sha}
          title={commit.message}
          meta={`${commit.author.username ?? "unknown"} ・ ${formatRelativeTime(commit.date)}`}
          trailing={
            loadingSha === commit.sha ? (
              <ActivityIndicator color={colors.roastedBean} />
            ) : (
              <Button label="読み込む" variant="secondary" size="small" onPress={() => load(commit)} disabled={loadingSha !== null} />
            )
          }
        />
      ))}
      {commits.length > SHOWN ? (
        <Button label={showAll ? "閉じる" : `ほか${commits.length - SHOWN}件`} variant="text" onPress={() => setShowAll((prev) => !prev)} />
      ) : null}
      {message ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  error: {
    fontSize: 12,
    color: colors.error,
  },
});
