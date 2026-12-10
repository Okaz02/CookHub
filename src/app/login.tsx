import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { toast } from "sonner-native";
import { colors } from "../theme";
import { Button } from "../components/ui/Button";
import { FormTextField } from "../components/form/FormTextField";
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
          <FormTextField
            name="username"
            style={styles.input}
            placeholder="ユーザー名"
            autoCapitalize="none"
          />
          <FormTextField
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
    gap: 16,
    padding: 20,
    backgroundColor: colors.surface,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
  },
  form: {
    gap: 12,
  },
  // A little larger than the default field, as the only thing on the screen.
  input: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
});
