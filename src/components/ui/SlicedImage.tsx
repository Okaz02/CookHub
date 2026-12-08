import { Asset } from 'expo-asset';
import { useState } from 'react';
import { Image, StyleSheet, View, type ImageRequireSource, type LayoutChangeEvent, type ViewProps } from 'react-native';

export type SliceSegment = { percent: number; stretch: boolean };

type Props = ViewProps & {
  source: ImageRequireSource;
  columnSegments: SliceSegment[];
  rowSegments: SliceSegment[];
  scale: number;
}

function layoutSlices(sliceSegments: SliceSegment[], imageSizePx: number, viewSizeDp: number, scale: number) {
  const segments = sliceSegments.map((segment) => ({ sourcePx: (segment.percent / 100) * imageSizePx, stretch: segment.stretch }));
  const fixedSizeDp = segments
    .filter((segment) => !segment.stretch)
    .reduce((totalDp, segment) => totalDp + segment.sourcePx / scale, 0);
  const stretchSourcePx = segments
    .filter((segment) => segment.stretch)
    .reduce((totalPx, segment) => totalPx + segment.sourcePx, 0);
  let sourceOffsetPx = 0;
  return segments.map((segment) => {
    const sizeDp = segment.stretch ? ((viewSizeDp - fixedSizeDp) * segment.sourcePx) / stretchSourcePx : segment.sourcePx / scale;
    const slice = { sourceOffsetPx, sourcePx: segment.sourcePx, sizeDp };
    sourceOffsetPx += segment.sourcePx;
    return slice;
  });
}


export function SlicedImage({ source, columnSegments, rowSegments, scale, onLayout, children, ...viewProps }: Props) {
  const [viewSize, setViewSize] = useState<{ width: number; height: number } | null>(null);

  const handleLayout = (layoutEvent: LayoutChangeEvent) => {
    const { width, height } = layoutEvent.nativeEvent.layout;
    setViewSize({ width, height });
    onLayout?.(layoutEvent);
  };

  const asset = Asset.fromModule(source);
  const sourceWidthPx = asset.width!;
  const sourceHeightPx = asset.height!;
  const columnSlices = viewSize ? layoutSlices(columnSegments, sourceWidthPx, viewSize.width, scale) : [];
  const rowSlices = viewSize ? layoutSlices(rowSegments, sourceHeightPx, viewSize.height, scale) : [];

  return (
    <View {...viewProps} onLayout={handleLayout}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {rowSlices.map((rowSlice) => (
          <View key={rowSlice.sourceOffsetPx} style={{ flexDirection: 'row', height: rowSlice.sizeDp }}>
            {columnSlices.map((columnSlice) => (
              <View key={columnSlice.sourceOffsetPx} style={{ width: columnSlice.sizeDp, height: rowSlice.sizeDp, overflow: 'hidden' }}>
                <Image
                  source={source}
                  resizeMode="stretch"
                  style={{
                    position: 'absolute',
                    width: (sourceWidthPx * columnSlice.sizeDp) / columnSlice.sourcePx,
                    height: (sourceHeightPx * rowSlice.sizeDp) / rowSlice.sourcePx,
                    left: (-columnSlice.sourceOffsetPx * columnSlice.sizeDp) / columnSlice.sourcePx,
                    top: (-rowSlice.sourceOffsetPx * rowSlice.sizeDp) / rowSlice.sourcePx,
                  }}
                />
              </View>
            ))}
          </View>
        ))}
      </View>
      {children}
    </View>
  );
}
