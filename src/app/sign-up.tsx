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
          <FormTextField
            name="username"
            style={styles.input}
            placeholder="ユーザー名"
            autoCapitalize="none"
          />
          <FormTextField
            name="email"
            style={styles.input}
            placeholder="メールアドレス"
            autoCapitalize="none"
            keyboardType="email-address"
          />
          <FormTextField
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
  input: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
});
