import { Children, type ReactElement, type ReactNode, type Ref } from "react";
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, useWindowDimensions, View, type FlatListInstance, type StyleProp, type ViewStyle } from "react-native";
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from "react-native-keyboard-controller";
import type { AnimatedRef } from "react-native-reanimated";
import type { NextPart } from "@/hooks/usePagedRequest";
import { colors, componentStyles, contentWidth, spacing } from "@/theme";

type RowsProps = { children?: ReactNode; rows: ReactElement[]; nextPart: NextPart | null };

export type ScrollRef = KeyboardAwareScrollViewRef;
export type ListRef = FlatListInstance;

type Props =
  | { preset: "fixed" | "scroll" | "centered"; children: ReactNode }
  | { preset: "form"; scrollRef?: AnimatedRef<ScrollRef>; children: ReactNode }
  | ({ preset: "list"; listRef?: Ref<ListRef> } & RowsProps)
  | ({ preset: "cards"; minCardWidth: number } & RowsProps);

export function Screen(props: Props) {
  const { preset, children } = props;
  switch (preset) {
    case "fixed":
      return <View style={styles.screen}>{children}</View>;
    case "scroll":
      return (
        <ScrollView style={styles.screen} contentContainerStyle={[styles.content, componentStyles.readingPage]}>
          {children}
        </ScrollView>
      );
    case "list":
      return <Rows {...props} style={[styles.rows, componentStyles.readingPage]} />;
    case "cards":
      return <Cards {...props} />;
    case "form": {
      const { scrollRef } = props;
      return (
        <KeyboardAwareScrollView
          ref={scrollRef}
          style={styles.screen}
          contentContainerStyle={[styles.content, componentStyles.readingPage]}
          keyboardShouldPersistTaps="handled"
          bottomOffset={spacing.xxxl}
        >
          {children}
        </KeyboardAwareScrollView>
      );
    }
    case "centered":
      return (
        <KeyboardAwareScrollView
          style={styles.screen}
          contentContainerStyle={[styles.content, componentStyles.readingPage, styles.centered]}
          keyboardShouldPersistTaps="handled"
          bottomOffset={spacing.xxxl}
          mode="layout"
        >
          {children}
        </KeyboardAwareScrollView>
      );
  }
}

// As many cards side by side as the window has room for, so none is stretched.
function Cards({ minCardWidth, rows, ...rowsProps }: RowsProps & { minCardWidth: number }) {
  const { width: windowWidth } = useWindowDimensions();
  const roomForCards = windowWidth - spacing.xl * 2;
  const columnCount = Math.max(1, Math.floor((roomForCards + spacing.lg) / (minCardWidth + spacing.lg)));
  const emptyCellCount = (columnCount - (rows.length % columnCount)) % columnCount;
  const cells = [
    ...rows.map((row) => (
      <View key={row.key} style={styles.cell}>
        {row}
      </View>
    )),
    ...Array.from({ length: emptyCellCount }, (_, index) => <View key={`empty-${index}`} style={styles.cell} />),
  ];
  // The key makes a new list for another number of columns, which a FlatList cannot change while it is shown.
  return <Rows key={columnCount} {...rowsProps} rows={cells} columnCount={columnCount} style={styles.cards} />;
}

function Rows({ listRef, rows, nextPart, columnCount = 1, style, children }: RowsProps & { listRef?: Ref<ListRef>; columnCount?: number; style: StyleProp<ViewStyle> }) {
  return (
    <FlatList
      ref={listRef}
      numColumns={columnCount}
      columnWrapperStyle={columnCount > 1 ? styles.cellRow : undefined}
      style={styles.screen}
      contentContainerStyle={style}
      data={rows}
      renderItem={({ item: row }) => row}
      ListHeaderComponent={Children.toArray(children).length > 0 ? <View style={styles.blocks}>{children}</View> : undefined}
      ListFooterComponent={nextPart ? <ActivityIndicator animating={nextPart.isLoading} color={colors.roastedBean} /> : undefined}
      onEndReached={nextPart?.load}
      onEndReachedThreshold={1}
      keyboardShouldPersistTaps="handled"
      renderScrollComponent={(scrollProps) => <KeyboardAwareScrollView {...scrollProps} bottomOffset={spacing.xxxl} />}
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  content: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  rows: {
    gap: spacing.sm,
    padding: spacing.xl,
  },
  cards: {
    gap: spacing.lg,
    padding: spacing.xl,
  },
  cellRow: {
    gap: spacing.lg,
  },
  cell: {
    flex: 1,
  },
  blocks: {
    gap: spacing.lg,
  },
  centered: {
    flexGrow: 1,
    justifyContent: "center",
    maxWidth: contentWidth.narrow + spacing.xl * 2,
  },
});
