import { useState } from "react";
import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { colors, textStyles, spacing } from "../../theme";
import { formatRecipeForSharing, type RecipeDetail } from "../../lib/api-recipe";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

type Props = {
  recipe: RecipeDetail;
};

// The recipe as text laid out for other recipe sites, to copy or send. Shown inside a Sheet.
export function RecipeSharePanel({ recipe }: Props) {
  const [isCopied, setIsCopied] = useState(false);
  const recipeUrl = Linking.createURL(`/tabs/recipe/${recipe.id}`);
  const sharingText = formatRecipeForSharing(recipe, { url: recipeUrl, changesCount: recipe.changes_count });

  async function copySharingText() {
    await Clipboard.setStringAsync(sharingText);
    setIsCopied(true);
  }

  async function openShareMenu() {
    try {
      await Share.share({ title: recipe.title, message: sharingText, url: recipeUrl });
    } catch {
      await copySharingText();
    }
  }

  return (
    <View style={styles.panel}>
      <Text style={styles.hint}>
        投稿サイトの入力欄に合わせた形で書き出しました。コピーして貼り付けるか、共有メニューから送れます。写真はレシピの写真をそのまま使ってください。
      </Text>
      <Card>
        <ScrollView style={styles.preview} nestedScrollEnabled>
          <Text style={styles.previewText} selectable>
            {sharingText}
          </Text>
        </ScrollView>
      </Card>
      <View style={styles.actions}>
        <Button
          label={isCopied ? "コピーしました" : "テキストをコピー"}
          icon={isCopied ? "check" : "content-copy"}
          variant="secondary"
          onPress={copySharingText}
          style={styles.action}
        />
        <Button label="共有メニュー" icon="ios-share" onPress={openShareMenu} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
  },
  hint: {
    ...textStyles.meta,
    lineHeight: 16,
  },
  preview: {
    maxHeight: 196,
  },
  previewText: {
    ...textStyles.meta,
    lineHeight: 16,
    color: colors.onSurface,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  action: {
    flex: 1,
  },
});
