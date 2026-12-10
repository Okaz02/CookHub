import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles } from "../../theme";
import type { IconName } from "./icons";

type Props = {
  title: string;
  body?: string;
  icon?: IconName;
  action?: ReactNode;
};

// What is missing in a few words, then one line on what to do about it.
export function EmptyState({ title, body, icon = "inbox", action }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <MaterialIcons name={icon} size={18} color={colors.mutedForest} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 4,
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  icon: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
    marginBottom: 4,
    borderRadius: 999,
    backgroundColor: colors.secondaryContainer,
  },
  title: {
    ...textStyles.itemTitle,
    textAlign: "center",
  },
  body: {
    ...textStyles.meta,
    lineHeight: 16,
    textAlign: "center",
  },
});
