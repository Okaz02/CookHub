import { StyleSheet, Text, View } from "react-native";
import { colors, spacing, textStyles } from "../../theme";
import { TextField } from "../ui/TextField";

export function VerificationCodeField({ sentToEmail }: { sentToEmail: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.guide}>{sentToEmail} に送った6桁の確認コードを、15分以内に入力してください。届かないときは、迷惑メールも確認してください。</Text>
      <TextField name="code" placeholder="確認コード" keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.md,
  },
  guide: {
    ...textStyles.body,
    color: colors.onSurfaceVariant,
  },
});
