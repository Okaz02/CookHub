import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { BottomSheet, RNHostView } from "@expo/ui";
import { colors, textStyles, spacing } from "../../theme";
import { IconButton } from "./IconButton";

type Props = {
  isVisible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

// A panel that slides up from the bottom, so it opens in view wherever the page is scrolled.
export function Sheet({ isVisible, title, onClose, children }: Props) {
  return (
    <BottomSheet isPresented={isVisible} onDismiss={onClose} snapPoints={["half", "full"]} contentPadding={0} containerColor={colors.surface}>
      <RNHostView>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <IconButton icon="close" label="閉じる" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {children}
          </ScrollView>
        </View>
      </RNHostView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    paddingTop: spacing.md,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.sm,
  },
  title: textStyles.heading,
  content: {
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
});
