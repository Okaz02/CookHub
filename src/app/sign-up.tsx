import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { spacing } from "../theme";
import { Text } from "../components/ui/Text";
import { Button } from "../components/ui/Button";
import { TextField, VerificationCodeField } from "../components/ui/TextField";
import { useAuth } from "../context/AuthContext";
import { useValidatedForm } from "../hooks/useValidatedForm";
import { errorReason } from "../lib/api";
import { requestRegistration } from "../lib/api-login";
import { signUpSchema, verificationCodeSchema } from "../lib/form-schemas";
import { Screen } from "../components/ui/Screen";

export default function SignUp() {
  const router = useRouter();
  const { finishSignUp } = useAuth();
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  const signUpForm = useValidatedForm(signUpSchema, { username: "", email: "", password: "" }, { mode: "onTouched" });
  const verificationForm = useValidatedForm(verificationCodeSchema, { code: "" });

  const sendVerificationCode = signUpForm.submitWith(async ({ username, email, password }) => {
    try {
      setRegistrationId(await requestRegistration(username, email.trim(), password));
      verificationForm.reset();
      toast.success("確認コードを送りました。");
    } catch (error) {
      toast.error("確認コードを送れませんでした。", { description: errorReason(error) });
    }
  });

  const submitVerificationCode = verificationForm.submitWith(async ({ code }) => {
    if (!registrationId) return;
    try {
      await finishSignUp(registrationId, code.normalize("NFKC").trim());
      router.replace("/tabs");
    } catch (error) {
      toast.error("登録できませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <Screen preset="centered">
      <Text preset="title" style={styles.title}>{registrationId ? "メールアドレスの確認" : "新規登録"}</Text>

      {registrationId ? (
        <>
          <FormProvider {...verificationForm}>
            <View style={styles.form}>
              <VerificationCodeField sentTo={signUpForm.getValues("email").trim()} />
            </View>
          </FormProvider>
          <Button label="登録する" size="lg" onPress={submitVerificationCode} isLoading={verificationForm.isSubmitting} />
          <Button label="確認コードを送り直す" variant="text" onPress={sendVerificationCode} isLoading={signUpForm.isSubmitting} />
          <Button label="入力した内容を直す" variant="text" onPress={() => setRegistrationId(null)} />
        </>
      ) : (
        <>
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

          <Button label="確認コードを送る" size="lg" onPress={sendVerificationCode} isLoading={signUpForm.isSubmitting} />

          {/* replace, not push: a pushed screen would leave this one mounted below it with the typed password. */}
          <Button label="すでにアカウントをお持ちの方はこちら" variant="text" onPress={() => router.replace("/login")} />
        </>
      )}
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
