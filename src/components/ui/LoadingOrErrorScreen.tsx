import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors } from "../../theme";

type Props = {
  // Shown instead of the spinner once loading has failed.
  errorMessage?: string;
  // Shown under the error message, such as a retry button.
  errorAction?: ReactNode;
  // Things the screen needs even while it waits, such as its Stack.Screen header.
  children?: ReactNode;
};

// The whole screen while its page is loading, or when it could not be loaded.
export function LoadingOrErrorScreen({ errorMessage, errorAction, children }: Props) {
  return (
    <View style={styles.screen}>
      {children}
      {errorMessage ? <Text style={styles.errorMessage}>{errorMessage}</Text> : <ActivityIndicator color={colors.roastedBean} />}
      {errorMessage ? errorAction : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 16,
    padding: 24,
    backgroundColor: colors.surface,
  },
  errorMessage: {
    color: colors.error,
    textAlign: "center",
  },
});
