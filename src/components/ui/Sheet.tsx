import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radii, textStyles, spacing } from "../../theme";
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
    <Modal visible={isVisible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="閉じる" />
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <IconButton icon="close" label="閉じる" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.sheetScrim,
  },
  sheet: {
    maxHeight: "85%",
    paddingTop: spacing.md,
    borderTopLeftRadius: radii.inner,
    borderTopRightRadius: radii.inner,
    borderCurve: "continuous",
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
