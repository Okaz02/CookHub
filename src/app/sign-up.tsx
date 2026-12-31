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
import { signUpSchema } from "../lib/form-schemas";
import { Screen } from "../components/ui/Screen";

export default function SignUp() {
  const router = useRouter();
  const { signUp } = useAuth();
  const signUpForm = useValidatedForm(signUpSchema, { username: "", email: "", password: "" }, { mode: "onTouched" });

  const submitSignUp = signUpForm.submitWith(async ({ username, email, password }) => {
    try {
      await signUp(username, email.trim(), password);
      router.replace("/tabs");
    } catch (error) {
      toast.error("登録できませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <Screen preset="centered">
      <Text preset="title" style={styles.title}>新規登録</Text>

      <FormProvider {...signUpForm}>
        <View style={styles.form}>
          <TextField
            name="username"
            placeholder="ユーザー名"
            autoCapitalize="none"
          />
          <TextField
            name="email"
            placeholder="メールアドレス"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <TextField
            name="password"
            placeholder="パスワード・8文字以上"
            secureTextEntry
          />
        </View>
      </FormProvider>

      <Button label="登録する" size="lg" onPress={submitSignUp} isLoading={signUpForm.isSubmitting} />

      {/* replace, not push: a pushed screen would leave this one mounted below it with the typed password. */}
      <Button label="すでにアカウントをお持ちの方はこちら" variant="text" onPress={() => router.replace("/login")} />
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
