import { useState } from "react";
import { View, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner-native";
import { colors, spacing } from "../theme";
import { Screen } from "../components/ui/Screen";
import { Text } from "../components/ui/Text";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { useValidatedForm } from "../hooks/useValidatedForm";
import { errorReason } from "../lib/api";
import { requestPasswordReset, resetPassword } from "../lib/api-login";
import { passwordResetRequestSchema, passwordResetSchema } from "../lib/form-schemas";

export default function ResetPassword() {
  const router = useRouter();
  const [passwordResetId, setPasswordResetId] = useState<string | null>(null);
  const emailForm = useValidatedForm(passwordResetRequestSchema, { email: "" }, { mode: "onTouched" });
  const newPasswordForm = useValidatedForm(passwordResetSchema, { code: "", password: "" }, { mode: "onTouched" });

  const sendVerificationCode = emailForm.submitWith(async ({ email }) => {
    try {
      setPasswordResetId(await requestPasswordReset(email.trim()));
      toast.success("登録されているメールアドレスなら、確認コードが届きます。");
    } catch (error) {
      toast.error("確認コードを送れませんでした。", { description: errorReason(error) });
    }
  });

  const submitNewPassword = newPasswordForm.submitWith(async ({ code, password }) => {
    if (!passwordResetId) return;
    try {
      await resetPassword(passwordResetId, code.trim(), password);
      toast.success("パスワードを変更しました。", { description: "新しいパスワードでログインしてください。" });
      router.replace("/login");
    } catch (error) {
      toast.error("パスワードを変更できませんでした。", { description: errorReason(error) });
    }
  });

  return (
    <Screen preset="centered">
      <Text preset="title" style={styles.title}>パスワードの再設定</Text>

      {passwordResetId ? (
        <>
          <FormProvider {...newPasswordForm}>
            <View style={styles.form}>
              <Text preset="body" style={styles.codeGuide}>
                {emailForm.getValues("email").trim()} に送った6桁の確認コードを、15分以内に入力してください。届かないときは、迷惑メールも確認してください。
              </Text>
              <TextField
                name="code"
                placeholder="確認コード"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={6}
              />
              <TextField name="password" placeholder="新しいパスワード・8文字以上" secureTextEntry />
            </View>
          </FormProvider>
          <Button label="パスワードを変更する" size="lg" onPress={submitNewPassword} isLoading={newPasswordForm.isSubmitting} />
          <Button label="確認コードを送り直す" variant="text" onPress={sendVerificationCode} isLoading={emailForm.isSubmitting} />
          <Button label="メールアドレスを直す" variant="text" onPress={() => setPasswordResetId(null)} />
        </>
      ) : (
        <>
          <FormProvider {...emailForm}>
            <TextField name="email" placeholder="登録したメールアドレス" autoCapitalize="none" keyboardType="email-address" />
          </FormProvider>
          <Button label="確認コードを送る" size="lg" onPress={sendVerificationCode} isLoading={emailForm.isSubmitting} />
        </>
      )}

      <Button label="ログインに戻る" variant="text" onPress={() => router.replace("/login")} />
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
  codeGuide: {
    color: colors.onSurfaceVariant,
  },
});
