import { useState } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../theme";
import { Button } from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage, type ErrorMessages } from "../lib/api";
import { formProblem, loginForm } from "../lib/forms";

const LOGIN_ERRORS: ErrorMessages = {
  401: "ユーザー名またはパスワードが違います。",
  429: "ログインの試行回数が多すぎます。しばらく待ってから再度お試しください。",
  default: "ログインに失敗しました。時間をおいて再度お試しください。",
};

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin() {
    const problem = formProblem(loginForm, { username, password });
    if (problem) {
      setErrorMessage(problem);
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await signIn(username, password);
      router.replace("/tabs");
    } catch (error) {
      setErrorMessage(apiErrorMessage(error, LOGIN_ERRORS));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>ログイン</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="ユーザー名"
          placeholderTextColor={colors.outline}
          autoCapitalize="none"
          value={username}
          onChangeText={setUsername}
        />
        <TextInput
          style={styles.input}
          placeholder="パスワード"
          placeholderTextColor={colors.outline}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
      </View>

      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

      <Button label="ログイン" size="large" onPress={handleLogin} loading={isSubmitting} />

      <Button label="アカウントをお持ちでない方はこちら" variant="text" onPress={() => router.push("/sign-in")} />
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
    borderWidth: 1,
    borderColor: colors.outlineVariant,
    backgroundColor: colors.surfaceContainerLowest,
    color: colors.onSurface,
  },
  errorText: {
    color: colors.error,
    textAlign: "center",
  },
});
