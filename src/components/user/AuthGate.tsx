import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";
import { Button } from "../ui/Button";

export function AuthGate({ signedIn, signedOut }: { signedIn: ReactNode; signedOut: ReactNode }) {
  const { status, retrySessionRestore } = useAuth();

  if (status === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.roastedBean} />
      </View>
    );
  }

  if (status === "unreachable") {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>サーバーに接続できませんでした。</Text>
        <Button label="再試行" onPress={retrySessionRestore} />
      </View>
    );
  }

  return <>{status === "signedIn" ? signedIn : signedOut}</>;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    gap: 16,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: colors.surface,
  },
  message: {
    fontSize: 14,
    color: colors.onSurface,
    textAlign: "center",
  },
});
