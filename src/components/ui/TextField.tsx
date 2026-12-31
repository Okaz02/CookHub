import { useController } from "react-hook-form";
import { StyleSheet } from "react-native";
import { colors } from "../../theme";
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
      <Text preset="body" style={styles.codeGuide}>
        {sentTo} に送った6桁の確認コードを、15分以内に入力してください。届かないときは、迷惑メールも確認してください。
      </Text>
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
    color: colors.onSurfaceVariant,
  },
});
