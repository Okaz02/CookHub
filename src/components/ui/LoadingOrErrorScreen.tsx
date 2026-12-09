import type { ReactNode } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { colors } from "../../theme";
import { ErrorNotice } from "./ErrorNotice";

type Props = {
  // Shown instead of the spinner once loading has failed.
  errorMessage?: string;
  // Why it failed, as the server put it (errorReason).
  errorDetail?: string;
  // Shown under the error message, such as a retry button.
  errorAction?: ReactNode;
  // Things the screen needs even while it waits, such as its Stack.Screen header.
  children?: ReactNode;
};

// The whole screen while its page is loading, or when it could not be loaded.
export function LoadingOrErrorScreen({ errorMessage, errorDetail, errorAction, children }: Props) {
  return (
    <View style={styles.screen}>
      {children}
      {errorMessage ? <ErrorNotice message={errorMessage} detail={errorDetail} /> : <ActivityIndicator color={colors.roastedBean} />}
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
});
