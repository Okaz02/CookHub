import { View, Text, StyleSheet } from "react-native";
import { useForm } from "react-hook-form";
import { useRouter } from "expo-router";
import { toast } from "sonner-native";
import { colors } from "../theme";
import { Button } from "../components/ui/Button";
import { FormTextField } from "../components/form/FormTextField";
import { useAuth } from "../context/AuthContext";
import { checkFormWith, notifyFirstFormError } from "../lib/form-validation";
import { apiErrorMessage, type ErrorMessagesByHttpStatus } from "../lib/api";
import { loginSchema } from "../lib/form-schemas";

const LOGIN_ERRORS: ErrorMessagesByHttpStatus = {
  401: "ユーザー名またはパスワードが違います。",
  429: "ログインの試行回数が多すぎます。しばらく待ってから再度お試しください。",
  default: "ログインに失敗しました。時間をおいて再度お試しください。",
};

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    mode: "onTouched",
    resolver: checkFormWith(loginSchema),
    defaultValues: { username: "", password: "" },
  });

  const submitLogin = handleSubmit(async ({ username, password }) => {
    try {
      await signIn(username, password);
      router.replace("/tabs");
    } catch (error) {
      toast.error(apiErrorMessage(error, LOGIN_ERRORS));
    }
  }, notifyFirstFormError);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>ログイン</Text>

      <View style={styles.form}>
        <FormTextField
          control={control}
          name="username"
          style={styles.input}
          placeholder="ユーザー名"
          autoCapitalize="none"
        />
        <FormTextField
          control={control}
          name="password"
          style={styles.input}
          placeholder="パスワード"
          secureTextEntry
        />
      </View>

      <Button label="ログイン" size="large" onPress={submitLogin} isLoading={isSubmitting} />

      <Button label="アカウントをお持ちでない方はこちら" variant="text" onPress={() => router.push("/sign-up")} />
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
  // A little larger than the default field, as the only thing on the screen.
  input: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
});
