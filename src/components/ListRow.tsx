import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";

type Props = {
  title: string;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  children?: ReactNode;
  onPress?: () => void;
};

// One tappable row; `children` go between the title and the meta line.
export function ListRow({ title, meta, leading, trailing, children, onPress }: Props) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      {leading}
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        {children}
        {meta ? (
          <Text style={styles.meta} numberOfLines={2}>
            {meta}
          </Text>
        ) : null}
      </View>
      {trailing === undefined ? (
        onPress ? <MaterialIcons name="chevron-right" size={20} color={colors.outline} /> : null
      ) : (
        trailing
      )}
    </Pressable>
  );
}

export function ListThumbnail({ uri }: { uri: string | null }) {
  return uri ? <Image style={styles.thumbnail} source={{ uri }} /> : <View style={styles.thumbnail} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainerLow,
  },
  body: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: colors.onSurface,
  },
  meta: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerHigh,
  },
});
