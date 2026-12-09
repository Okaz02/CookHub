import { StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

type Props = {
  // What could not be done, written where the notice is used, e.g. "家系図を読み込めませんでした。"
  message: string;
  // Why, as the server put it (errorReason). Left out when unknown.
  detail?: string;
};

// A load that failed, shown in place of what it would have shown. Failed button presses use toast.error instead.
export function ErrorNotice({ message, detail }: Props) {
  return (
    <View style={styles.notice}>
      <Text style={styles.message}>{message}</Text>
      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    alignItems: "center",
    gap: 4,
  },
  message: {
    color: colors.error,
    textAlign: "center",
  },
  detail: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: "center",
  },
});
