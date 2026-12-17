import { StyleSheet, View } from "react-native";
import { IconButton } from "./IconButton";

type Props = {
  rowIndex: number;
  rowCount: number;
  onMove: (offset: number) => void;
  onRemove: () => void;
};

// Up / down / remove buttons for one row of an editable list.
export function RowControls({ rowIndex, rowCount, onMove, onRemove }: Props) {
  return (
    <View style={styles.controls}>
      <IconButton icon="arrow-upward" label="上へ" onPress={() => onMove(-1)} disabled={rowIndex === 0} />
      <IconButton
        icon="arrow-downward"
        label="下へ"
        onPress={() => onMove(1)}
        disabled={rowIndex === rowCount - 1}
      />
      <IconButton icon="close" label="削除" onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  controls: {
    flexDirection: "row",
  },
});
