import { Children, type ReactElement, type ReactNode } from "react";
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import type { NextPart } from "../../hooks/usePagedRequest";
import { colors, spacing } from "../../theme";

type Props =
  | { preset: "fixed" | "scroll" | "form" | "centered"; children: ReactNode }
  | { preset: "list"; children?: ReactNode; rows: ReactElement[]; rowGap?: number; nextPart: NextPart | null };

export function Screen(props: Props) {
  const { preset, children } = props;
  switch (preset) {
    case "fixed":
      return <View style={styles.screen}>{children}</View>;
    case "scroll":
      return (
        <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      );
    case "list": {
      const { rows, rowGap = spacing.sm, nextPart } = props;
      return (
        <FlatList
          style={styles.screen}
          contentContainerStyle={[styles.rows, { gap: rowGap }]}
          data={rows}
          renderItem={({ item: row }) => row}
          ListHeaderComponent={Children.toArray(children).length > 0 ? <View style={styles.blocks}>{children}</View> : undefined}
          ListFooterComponent={nextPart ? <ActivityIndicator animating={nextPart.isLoading} color={colors.roastedBean} /> : undefined}
          onEndReached={nextPart?.load}
          onEndReachedThreshold={1}
          keyboardShouldPersistTaps="handled"
          renderScrollComponent={(scrollProps) => <KeyboardAwareScrollView {...scrollProps} bottomOffset={spacing.xxxl} />}
        />
      );
    }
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
  rows: {
    padding: spacing.xl,
  },
  blocks: {
    gap: spacing.lg,
  },
  centered: {
    flexGrow: 1,
    justifyContent: "center",
  },
});
