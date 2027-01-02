import type { ReactElement } from "react";
import { Platform, StyleSheet, View, type ViewStyle } from "react-native";
import type { UseFieldArrayReturn } from "react-hook-form";
import type { AnimatedRef } from "react-native-reanimated";
import Sortable from "react-native-sortables";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import type { ScrollRef } from "@/components/ui/Screen";
import { colors, controlHeight, iconSize, spacing } from "@/theme";

type Props = {
  lines: Pick<UseFieldArrayReturn, "fields" | "move">;
  // The screen scrolls by itself while a row is held near its edge.
  scrollRef: AnimatedRef<ScrollRef>;
  renderRow: (rowIndex: number, dragHandle: ReactElement) => ReactElement;
};

export function SortableRows({ lines, scrollRef, renderRow }: Props) {
  return (
    <Sortable.Grid
      data={lines.fields}
      keyExtractor={({ id }) => id}
      renderItem={({ index }) =>
        renderRow(index, <DragHandle onMoveUp={() => index > 0 && lines.move(index, index - 1)} onMoveDown={() => index < lines.fields.length - 1 && lines.move(index, index + 1)} />)
      }
      onDragEnd={({ fromIndex, toIndex }) => fromIndex !== toIndex && lines.move(fromIndex, toIndex)}
      customHandle
      dragActivationDelay={0}
      overDrag="vertical"
      activeItemScale={1}
      activeItemShadowOpacity={0}
      rowGap={spacing.sm}
      scrollableRef={scrollRef}
    />
  );
}

// Dragging needs a finger or a mouse; the arrow keys and the screen reader's actions do the same.
function DragHandle({ onMoveUp, onMoveDown }: { onMoveUp: () => void; onMoveDown: () => void }) {
  return (
    <Sortable.Handle>
      <View
        style={styles.handle}
        tabIndex={0}
        accessible
        accessibilityRole="button"
        accessibilityLabel="並べ替え"
        accessibilityActions={[
          { name: "moveUp", label: "上へ" },
          { name: "moveDown", label: "下へ" },
        ]}
        onAccessibilityAction={({ nativeEvent }) => (nativeEvent.actionName === "moveUp" ? onMoveUp() : onMoveDown())}
        onKeyDown={({ nativeEvent }) => {
          if (nativeEvent.key === "ArrowUp") onMoveUp();
          if (nativeEvent.key === "ArrowDown") onMoveDown();
        }}
      >
        <MaterialIcons name="menu" size={iconSize.md} color={colors.outline} />
      </View>
    </Sortable.Handle>
  );
}

const styles = StyleSheet.create({
  handle: {
    width: controlHeight.sm,
    height: controlHeight.md,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({ web: { cursor: "grab" } as unknown as ViewStyle }),
  },
});
