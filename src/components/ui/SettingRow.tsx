import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, spacing, iconSize } from "@/theme";
import { InfoButton } from "./InfoButton";
import { Text } from "./Text";
import type { IconName } from "./icons";

type Props = {
  title: string;
  // Part of what the row says; remarks that only some readers need go into `info`.
  hint?: string;
  info?: string;
  icon?: IconName;
  control?: ReactNode;
  hasTopDivider?: boolean;
  children?: ReactNode;
};

export function SettingRow({ title, hint, info, icon, control, hasTopDivider = false, children }: Props) {
  return (
    <View style={[styles.setting, hasTopDivider && styles.topDivider]}>
      <View style={styles.header}>
        <View style={styles.label}>
          {icon ? <MaterialIcons name={icon} size={iconSize.md} color={colors.mutedForest} /> : null}
          <View style={styles.text}>
            <View style={styles.titleRow}>
              <Text preset="body" style={styles.title}>{title}</Text>
              {info ? <InfoButton about={title}>{info}</InfoButton> : null}
            </View>
            {hint ? <Text preset="meta">{hint}</Text> : null}
          </View>
        </View>
        {control}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  setting: {
    gap: spacing.sm,
  },
  topDivider: {
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  label: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  text: {
    flex: 1,
    gap: spacing.xxs,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  title: {
    flexShrink: 1,
  },
});
