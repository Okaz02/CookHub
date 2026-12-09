import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors, textStyles } from "../../theme";
import { PLACEHOLDER_IMAGE, RemoteImage } from "./RemoteImage";

type Props = {
  title: string;
  // A short line above the title saying what the row is, e.g. how a linked recipe relates.
  overline?: string;
  meta?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  children?: ReactNode;
  onPress?: () => void;
};

// One tappable row; `children` go between the title and the meta line.
export function ListRow({ title, overline, meta, leading, trailing, children, onPress }: Props) {
  return (
    <Pressable style={styles.row} onPress={onPress} disabled={!onPress}>
      {leading}
      <View style={styles.body}>
        {overline ? <Text style={styles.meta}>{overline}</Text> : null}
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
  return <RemoteImage uri={uri} style={styles.thumbnail} placeholder={PLACEHOLDER_IMAGE.recipe} />;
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
    minWidth: 0,
    gap: 4,
  },
  title: textStyles.itemTitle,
  meta: textStyles.meta,
  thumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
  },
});
