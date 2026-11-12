import type { ComponentProps } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

const FEATURES: { icon: IconName; title: string; body: string }[] = [
  { icon: "history", title: "変更がすべて残る", body: "レシピを直すたびに履歴が残り、いつでも前の作り方に戻せます。" },
  { icon: "fork-right", title: "自分好みにアレンジ", body: "気に入ったレシピをコピーして、人数や調理器具に合わせて作り変えられます。" },
  { icon: "call-merge", title: "改良を元のレシピへ", body: "アレンジでうまくいった変更を、元のレシピの作者に提案できます。" },
];

export default function Welcome() {
  const router = useRouter();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.brand}>CookHub</Text>
        <Text style={styles.headline}>世界のレシピを、みんなで改良。</Text>
        <Text style={styles.lead}>レシピの更新を記録し、自分に合うようにアレンジし、良いアレンジを元のレシピに取り込む。</Text>
      </View>

      <View style={styles.features}>
        {FEATURES.map((feature) => (
          <View key={feature.title} style={styles.feature}>
            <MaterialIcons name={feature.icon} size={24} color={colors.mutedForest} />
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>{feature.title}</Text>
              <Text style={styles.featureBody}>{feature.body}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable style={styles.primaryButton} onPress={() => router.push("/sign-in")}>
          <Text style={styles.primaryButtonText}>はじめる</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => router.push("/login")}>
          <Text style={styles.secondaryButtonText}>ログイン</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: 32,
    padding: 24,
  },
  hero: {
    gap: 12,
  },
  brand: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.dustyRose,
  },
  headline: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.primary,
  },
  lead: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.onSurfaceVariant,
  },
  features: {
    gap: 16,
  },
  feature: {
    flexDirection: "row",
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  featureText: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurface,
  },
  featureBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.onSurfaceVariant,
  },
  actions: {
    gap: 12,
  },
  primaryButton: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: colors.linenCream,
    fontWeight: "700",
  },
  secondaryButton: {
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.roastedBean,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: colors.roastedBean,
    fontWeight: "700",
  },
});
