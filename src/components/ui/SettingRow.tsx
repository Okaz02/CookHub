import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  title: string;
  hint?: string;
  icon?: IconName;
  // The control that sets it, at the right: a switch, a stepper.
  control?: ReactNode;
  // Separates it from the setting above, in a list of settings.
  hasTopDivider?: boolean;
  // Anything that needs more room than the right side, under the title.
  children?: ReactNode;
};

// One setting: what it is and a short explanation, with its control at the right.
export function SettingRow({ title, hint, icon, control, hasTopDivider = false, children }: Props) {
  return (
    <View style={[styles.setting, hasTopDivider && styles.topDivider]}>
      <View style={styles.header}>
        {icon ? <MaterialIcons name={icon} size={20} color={colors.mutedForest} /> : null}
        <View style={styles.text}>
          <Text style={styles.title}>{title}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </View>
        {control}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  setting: {
    gap: 10,
  },
  topDivider: {
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colors.outlineVariant,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
  },
  hint: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
});
