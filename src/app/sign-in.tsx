import { useState } from "react";
import { View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../theme";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";

export default function SignIn() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSignIn() {
    if (!username || !email || !password) {
      setErrorMessage("ユーザー名・メールアドレス・パスワードを入力してください。");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("パスワードは8文字以上にしてください。");
      return;
    }
    if (/[<>]/.test(username)) {
      setErrorMessage("ユーザー名に「<」「>」は使えません。");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await signUp(username, email, password);
      router.replace("/tabs");
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage("そのユーザー名またはメールアドレスは既に使われています。");
      } else if (error instanceof ApiError && error.status === 400) {
        setErrorMessage("入力内容を確認してください。メールアドレスの形式やパスワードの長さ（8〜72文字）が正しくない可能性があります。");
      } else if (error instanceof ApiError && error.status === 429) {
        setErrorMessage("登録の試行回数が多すぎます。しばらく待ってから再度お試しください。");
      } else {
        setErrorMessage("登録に失敗しました。時間をおいて再度お試しください。");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>新規登録</Text>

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
          placeholder="メールアドレス"
          placeholderTextColor={colors.outline}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="パスワード（8文字以上）"
          placeholderTextColor={colors.outline}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
      </View>

      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

      <Pressable style={styles.submitButton} onPress={handleSignIn} disabled={isSubmitting}>
        {isSubmitting ? (
          <ActivityIndicator color={colors.linenCream} />
        ) : (
          <Text style={styles.submitButtonText}>登録する</Text>
        )}
      </Pressable>

      <Pressable onPress={() => router.push("/login")}>
        <Text style={styles.linkText}>すでにアカウントをお持ちの方はこちら</Text>
      </Pressable>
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
  submitButton: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.roastedBean,
    justifyContent: "center",
    alignItems: "center",
  },
  submitButtonText: {
    color: colors.linenCream,
    fontWeight: "700",
  },
  linkText: {
    color: colors.dustyRose,
    textAlign: "center",
  },
});
