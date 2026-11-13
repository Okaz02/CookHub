import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

export function AuthGate({ signedIn, signedOut }: { signedIn: ReactNode; signedOut: ReactNode }) {
  const { status, retry } = useAuth();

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
        <Pressable style={styles.button} onPress={retry}>
          <Text style={styles.buttonText}>再試行</Text>
        </Pressable>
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
  button: {
    paddingHorizontal: 24,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    backgroundColor: colors.roastedBean,
  },
  buttonText: {
    color: colors.linenCream,
    fontWeight: "700",
  },
});
