import { useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";
import { formatRecipeForSharing, type RecipeDetail } from "../lib/api-recipe";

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
        <Pressable onPress={onClose}>
          <MaterialIcons name="close" size={20} color={colors.outline} />
        </Pressable>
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
        <Pressable style={styles.secondary} onPress={copy}>
          <MaterialIcons name={copied ? "check" : "content-copy"} size={16} color={colors.roastedBean} />
          <Text style={styles.secondaryText}>{copied ? "コピーしました" : "テキストをコピー"}</Text>
        </Pressable>
        <Pressable style={styles.primary} onPress={share}>
          <MaterialIcons name="ios-share" size={16} color={colors.linenCream} />
          <Text style={styles.primaryText}>共有メニュー</Text>
        </Pressable>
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
  secondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.roastedBean,
  },
  secondaryText: {
    fontSize: 13,
    color: colors.roastedBean,
  },
  primary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.roastedBean,
  },
  primaryText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.linenCream,
  },
});
