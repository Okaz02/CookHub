import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { colors, spacing } from "../../theme";

type Props = {
  preset: "fixed" | "scroll" | "form" | "centered";
  children: ReactNode;
};

export function Screen({ preset, children }: Props) {
  switch (preset) {
    case "fixed":
      return <View style={styles.screen}>{children}</View>;
    case "scroll":
      return (
        <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      );
    case "form":
      return (
        <KeyboardAwareScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bottomOffset={spacing.xxxl}>
          {children}
        </KeyboardAwareScrollView>
      );
    case "centered":
      return (
        <KeyboardAwareScrollView
          style={styles.screen}
          contentContainerStyle={[styles.content, styles.centered]}
          keyboardShouldPersistTaps="handled"
          bottomOffset={spacing.xxxl}
          mode="layout"
        >
          {children}
        </KeyboardAwareScrollView>
      );
  }
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  centered: {
    flexGrow: 1,
    justifyContent: "center",
  },
});
