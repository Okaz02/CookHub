import { useState } from "react";
import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { colors } from "../../theme";
import { formatRecipeForSharing, type RecipeDetail } from "../../lib/api-recipe";
import { Button } from "../ui/Button";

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
      <ScrollView style={styles.preview} nestedScrollEnabled>
        <Text style={styles.previewText} selectable>
          {sharingText}
        </Text>
      </ScrollView>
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
    gap: 10,
  },
  hint: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurfaceVariant,
  },
  preview: {
    maxHeight: 220,
    padding: 10,
    borderRadius: 8,
    backgroundColor: colors.surfaceContainerLow,
  },
  previewText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onSurface,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  action: {
    flex: 1,
  },
});
