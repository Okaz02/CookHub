import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { SettingRow } from "../components/ui/SettingRow";
import { colors, textStyles, spacing } from "../theme";

export default function Welcome() {
  const router = useRouter();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.hero}>
        <Text style={styles.brand}>CookHub</Text>
        <Text style={styles.headline}>世界のレシピを、みんなで改良。</Text>
        <Text style={styles.lead}>
          レシピの更新を記録し、自分に合うようにアレンジし、良いアレンジを元のレシピに取り込む。
        </Text>
      </View>

      <View style={styles.features}>
        <Card>
          <SettingRow icon="history" title="変更はすべて残る" hint="レシピは直すたびに履歴が残り、いつでも前の作り方に戻せます。" />
        </Card>

        <Card>
          <SettingRow icon="fork-right" title="自分好みにアレンジ" hint="気に入ったレシピをコピーして、人数や調理器具に合わせて作り変えられます。" />
        </Card>

        <Card>
          <SettingRow icon="call-merge" title="改良を元のレシピへ" hint="アレンジでうまく行った変更を、元のレシピの作者に提案できます。" />
        </Card>
      </View>

      <View style={styles.actions}>
        <Button
          label="はじめる"
          size="lg"
          onPress={() => router.push("/sign-up")}
        />
        <Button
          label="ログイン"
          size="lg"
          variant="secondary"
          onPress={() => router.push("/login")}
        />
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
    gap: spacing.lg,
    padding: spacing.xl,
  },
  hero: {
    gap: spacing.md,
  },
  brand: {
    ...textStyles.bodyStrong,
    color: colors.dustyRose,
  },
  headline: textStyles.title,
  lead: {
    ...textStyles.body,
    color: colors.onSurfaceVariant,
  },
  features: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.md,
  },
});
