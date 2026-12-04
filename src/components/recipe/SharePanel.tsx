import { useState } from "react";
import { ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { colors } from "../../theme";
import { formatRecipeForSharing, type RecipeDetail } from "../../lib/api-recipe";
import { Button } from "../ui/Button";
import { IconButton } from "../ui/IconButton";

type Props = {
  recipe: RecipeDetail;
  onClose: () => void;
};

export function SharePanel({ recipe, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const url = Linking.createURL(`/tabs/recipe/${recipe.id}`);
  const text = formatRecipeForSharing(recipe, { url, changesCount: recipe.changes_count });

  async function copy() {
    await Clipboard.setStringAsync(text);
    setCopied(true);
  }

  async function share() {
    try {
      await Share.share({ title: recipe.title, message: text, url });
    } catch {
      await copy();
    }
  }

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.title}>ほかのサイトに投稿する</Text>
        <IconButton icon="close" label="閉じる" variant="plain" color={colors.outline} onPress={onClose} />
      </View>
      <Text style={styles.hint}>
        投稿サイトの入力欄に合わせた形で書き出しました。コピーして貼り付けるか、共有メニューから送れます。写真はレシピの写真をそのまま使ってください。
      </Text>
      <ScrollView style={styles.preview} nestedScrollEnabled>
        <Text style={styles.previewText} selectable>
          {text}
        </Text>
      </ScrollView>
      <View style={styles.actions}>
        <Button
          label={copied ? "コピーしました" : "テキストをコピー"}
          icon={copied ? "check" : "content-copy"}
          variant="secondary"
          onPress={copy}
          style={styles.action}
        />
        <Button label="共有メニュー" icon="ios-share" onPress={share} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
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
