import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Button } from "../components/ui/Button";
import { IconContext } from "../components/ui/IconContext";
import { colors } from "../theme";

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
        <IconContext icon="history" title="変更はすべて残る">
          レシピは直すたびに履歴が残り、いつでも前の作り方に戻せます。
        </IconContext>

        <IconContext icon="fork-right" title="自分好みにアレンジ">
          気に入ったレシピをコピーして、人数や調理器具に合わせて作り変えられます。
        </IconContext>

        <IconContext icon="call-merge" title="改良を元のレシピへ">
          アレンジでうまく行った変更を、元のレシピの作者に提案できます。
        </IconContext>
      </View>

      <View style={styles.actions}>
        <Button
          label="はじめる"
          size="large"
          onPress={() => router.push("/sign-up")}
        />
        <Button
          label="ログイン"
          size="large"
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
    gap: 16,
    padding: 20,
  },
  hero: {
    gap: 12,
  },
  brand: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.dustyRose,
  },
  headline: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.primary,
  },
  lead: {
    fontSize: 12,
    lineHeight: 16,
    color: colors.onSurfaceVariant,
  },
  features: {
    gap: 16,
  },
  actions: {
    gap: 12,
  },
});
