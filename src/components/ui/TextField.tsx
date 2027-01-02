import { useController } from "react-hook-form";
import { StyleSheet, View } from "react-native";
import { colors, spacing } from "@/theme";
import { InfoButton } from "./InfoButton";
import { InputBox, type InputBoxProps } from "./InputBox";
import { Text } from "./Text";

type Props = Omit<InputBoxProps, "ref" | "leading" | "trailing" | "inputStyle" | "value" | "onChangeText" | "onBlur"> & {
  name: string;
};

export function TextField({ name, style, ...inputBoxProps }: Props) {
  const {
    field: { ref, value, onChange, onBlur },
    fieldState: { error },
  } = useController<Record<string, string>>({ name });
  return <InputBox ref={ref} value={value} onChangeText={onChange} onBlur={onBlur} style={[error && styles.error, style]} {...inputBoxProps} />;
}

export function VerificationCodeField({ sentTo }: { sentTo: string }) {
  return (
    <>
      <View style={styles.codeGuide}>
        <Text preset="body" style={styles.codeGuideText}>
          {sentTo} に送った6桁の確認コードを入力してください。
        </Text>
        <InfoButton about="確認コード">15分以内に入力してください。届かないときは、迷惑メールも確認してください。</InfoButton>
      </View>
      <TextField
        name="code"
        placeholder="確認コード"
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={6}
      />
    </>
  );
}

const styles = StyleSheet.create({
  error: {
    borderColor: colors.error,
  },
  codeGuide: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  codeGuideText: {
    flexShrink: 1,
    color: colors.onSurfaceVariant,
  },
});
