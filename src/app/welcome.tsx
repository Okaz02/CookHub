import { StyleSheet, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { SettingRow } from "../components/ui/SettingRow";
import { colors, spacing } from "../theme";
import { Text } from "../components/ui/Text";
import { Screen } from "../components/ui/Screen";
import { useAuth } from "../context/AuthContext";

export default function Welcome() {
  const router = useRouter();
  const { account } = useAuth();
  if (account) return <Redirect href="/tabs" />;

  return (
    <Screen preset="centered">
      <View style={styles.hero}>
        <Text preset="body" style={styles.brand}>CookHub</Text>
        <Text preset="title">世界のレシピを、みんなで改良。</Text>
        <Text preset="body" style={styles.lead}>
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: spacing.md,
  },
  brand: {
    color: colors.dustyRose,
  },
  lead: {
    color: colors.onSurfaceVariant,
  },
  features: {
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.md,
  },
});
