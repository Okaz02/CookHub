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
import { signUpSchema } from "../lib/form-schemas";

export default function SignUp() {
  const router = useRouter();
  const { signUp } = useAuth();
  const signUpForm = useValidatedForm(signUpSchema, { username: "", email: "", password: "" }, { checkWhen: "touched" });

  const submitSignUp = signUpForm.submitWith(async ({ username, email, password }) => {
    try {
      await signUp(username, email, password);
      router.replace("/tabs");
    } catch (error) {
      toast.error("登録できませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>新規登録</Text>

      <FormScope form={signUpForm}>
        <View style={styles.form}>
          <TextField
            name="username"
            style={styles.input}
            placeholder="ユーザー名"
            autoCapitalize="none"
          />
          <TextField
            name="email"
            style={styles.input}
            placeholder="メールアドレス"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextField
            name="password"
            style={styles.input}
            placeholder="パスワード・8文字以上"
            secureTextEntry
          />
        </View>
      </FormScope>


      <Button label="登録する" size="large" onPress={submitSignUp} isLoading={signUpForm.isSubmitting} />

      <Button label="すでにアカウントをお持ちの方はこちら" variant="text" onPress={() => router.push("/login")} />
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
  input: {
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
  },
});
