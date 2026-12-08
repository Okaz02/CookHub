import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { IconName } from "../components/ui/icons";
import { Button } from "../components/ui/Button";
import { colors } from "../theme";

const WELCOME_FEATURES: { icon: IconName; title: string; body: string }[] = [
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
        {WELCOME_FEATURES.map((feature) => (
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
        <Button label="はじめる" size="large" onPress={() => router.push("/sign-up")} />
        <Button label="ログイン" size="large" variant="secondary" onPress={() => router.push("/login")} />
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
});
