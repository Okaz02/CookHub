import { View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { spacing } from "../theme";
import { Text } from "../components/ui/Text";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { useAuth } from "../context/AuthContext";
import { useValidatedForm } from "../hooks/useValidatedForm";
import { errorReason } from "../lib/api";
import { loginSchema } from "../lib/form-schemas";
import { Screen } from "../components/ui/Screen";

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const loginForm = useValidatedForm(loginSchema, { username: "", password: "" }, { mode: "onTouched" });

  const submitLogin = loginForm.submitWith(async ({ username, password }) => {
    try {
      await signIn(username, password);
      router.replace("/tabs");
    } catch (error) {
      toast.error("ログインできませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <Screen preset="centered">
      <Text preset="title" style={styles.title}>ログイン</Text>

      <FormProvider {...loginForm}>
        <View style={styles.form}>
          <TextField
            name="username"
            placeholder="ユーザー名"
            autoCapitalize="none"
          />
          <TextField
            name="password"
            placeholder="パスワード"
            secureTextEntry
          />
        </View>
      </FormProvider>

      <Button label="ログイン" size="lg" onPress={submitLogin} isLoading={loginForm.isSubmitting} />

      <Button label="パスワードを忘れた方はこちら" variant="text" onPress={() => router.replace("/reset-password")} />

      {/* replace, not push: a pushed screen would leave this one mounted below it with the typed password. */}
      <Button label="アカウントをお持ちでない方はこちら" variant="text" onPress={() => router.replace("/sign-up")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    textAlign: "center",
  },
  form: {
    gap: spacing.md,
  },
});
