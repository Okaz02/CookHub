import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, hitSlopFor, iconSize, spacing } from "@/theme";
import { PopoverButton } from "./PopoverButton";
import { Text } from "./Text";

const PANEL_WIDTH = 300;

type Props = {
  about: string;
  children: ReactNode;
};

// For remarks that only some readers need: they stay out of the screen until the ⓘ is pressed.
export function InfoButton({ about, children }: Props) {
  return (
    <PopoverButton
      label={`${about}について`}
      button={<MaterialIcons name="info-outline" size={iconSize.sm} color={colors.outline} />}
      hitSlop={hitSlopFor(iconSize.sm)}
      width={PANEL_WIDTH}
    >
      {() => <View style={styles.notes}>{typeof children === "string" ? <Text preset="body">{children}</Text> : children}</View>}
    </PopoverButton>
  );
}

const styles = StyleSheet.create({
  notes: {
    gap: spacing.sm,
    padding: spacing.lg,
  },
});
