import { View, Text, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { toast } from "sonner-native";
import { colors } from "../theme";
import { Button } from "../components/ui/Button";
import { FormTextField } from "../components/form/FormTextField";
import { FormScope } from "../components/form/FormScope";
import { useAuth } from "../context/AuthContext";
import { useValidatedForm } from "../hooks/useValidatedForm";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../lib/api";
import { signUpSchema } from "../lib/form-schemas";

const SIGN_UP_ERRORS: ErrorMessagesByHttpStatus = {
  409: "そのユーザー名またはメールアドレスは既に使われています。",
  400: "メールアドレスの形式か、パスワードの長さが正しくありません。パスワードは8〜72文字です。",
  429: "登録の試行回数が多すぎます。しばらく待ってから再度お試しください。",
  default: "登録に失敗しました。時間をおいて再度お試しください。",
};

export default function SignUp() {
  const router = useRouter();
  const { signUp } = useAuth();
  const signUpForm = useValidatedForm(signUpSchema, { username: "", email: "", password: "" }, { checkWhen: "touched" });

  const submitSignUp = signUpForm.submitWith(async ({ username, email, password }) => {
    try {
      await signUp(username, email, password);
      router.replace("/tabs");
    } catch (error) {
      toast.error(apiErrorMessage(error, SIGN_UP_ERRORS));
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
    gap: 24,
    padding: 24,
    backgroundColor: colors.surface,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "center",
  },
  form: {
    gap: 12,
  },
  input: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
});
