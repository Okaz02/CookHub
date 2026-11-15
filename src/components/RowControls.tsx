import { Pressable, StyleSheet, View } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import { colors } from "../theme";

type Props = {
  index: number;
  count: number;
  onMove: (offset: number) => void;
  onRemove: () => void;
};

// Up / down / remove buttons for one row of an editable list.
export function RowControls({ index, count, onMove, onRemove }: Props) {
  const isFirst = index === 0;
  const isLast = index === count - 1;
  return (
    <View style={styles.controls}>
      <Pressable style={styles.button} onPress={() => onMove(-1)} disabled={isFirst}>
        <MaterialIcons name="arrow-upward" size={18} color={isFirst ? colors.outlineVariant : colors.outline} />
      </Pressable>
      <Pressable style={styles.button} onPress={() => onMove(1)} disabled={isLast}>
        <MaterialIcons name="arrow-downward" size={18} color={isLast ? colors.outlineVariant : colors.outline} />
      </Pressable>
      <Pressable style={styles.button} onPress={onRemove}>
        <MaterialIcons name="close" size={18} color={colors.outline} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: "row",
  },
  button: {
    padding: 2,
  },
});
