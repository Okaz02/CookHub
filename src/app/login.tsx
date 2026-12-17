import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { toast } from "sonner-native";
import { colors, textStyles, radii, spacing } from "../theme";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { FormScope } from "../components/form/FormScope";
import { useAuth } from "../context/AuthContext";
import { useValidatedForm } from "../hooks/useValidatedForm";
import { errorReason } from "../lib/api";
import { loginSchema } from "../lib/form-schemas";

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const loginForm = useValidatedForm(loginSchema, { username: "", password: "" }, { checkWhen: "touched" });

  const submitLogin = loginForm.submitWith(async ({ username, password }) => {
    try {
      await signIn(username, password);
      router.replace("/tabs");
    } catch (error) {
      toast.error("ログインできませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>ログイン</Text>

      <FormScope form={loginForm}>
        <View style={styles.form}>
          <TextField
            name="username"
            style={styles.input}
            placeholder="ユーザー名"
            autoCapitalize="none"
          />
          <TextField
            name="password"
            style={styles.input}
            placeholder="パスワード"
            secureTextEntry
          />
        </View>
      </FormScope>

      <Button label="ログイン" size="large" onPress={submitLogin} isLoading={loginForm.isSubmitting} />

      <Button label="アカウントをお持ちでない方はこちら" variant="text" onPress={() => router.push("/sign-up")} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    gap: spacing.lg,
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  title: {
    ...textStyles.title,
    textAlign: "center",
  },
  form: {
    gap: spacing.md,
  },
  // A little larger than the default field, as the only thing on the screen.
  input: {
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
});
