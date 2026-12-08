import { Children, type ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

function splitIntoTwoRows(burnerNodes: ReactNode[]) {
  if (burnerNodes.length <= 2) return [burnerNodes];
  const firstRowCount = Math.ceil(burnerNodes.length / 2);
  return [burnerNodes.slice(0, firstRowCount), burnerNodes.slice(firstRowCount)];
}

export function BurnerLayout({ children, style, ...viewProps }: ViewProps) {
  const rows = splitIntoTwoRows(Children.toArray(children));
  return (
    <View {...viewProps} style={[{ justifyContent: 'space-evenly' }, style]}>
      {rows.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: 'row', justifyContent: 'space-evenly', alignItems: 'center' }}>
          {row}
        </View>
      ))}
    </View>
  );
}
