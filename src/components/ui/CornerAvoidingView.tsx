import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

type RoundedFrameShape = {
  frameRef: RefObject<View | null>;
  frameSize: { width: number; height: number };
  radius: number;
  padding: number;
};

const RoundedFrameContext = createContext<RoundedFrameShape | null>(null);

type RoundedFrameProps = {
  radius: number;
  padding: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function RoundedFrame({ radius, padding, style, children }: RoundedFrameProps) {
  const frameRef = useRef<View>(null);
  const [frameSize, setFrameSize] = useState({ width: 0, height: 0 });
  return (
    <RoundedFrameContext.Provider value={{ frameRef, frameSize, radius, padding }}>
      <View
        ref={frameRef}
        style={[{ borderRadius: radius, borderCurve: "continuous", padding }, style]}
        onLayout={(layoutEvent) => setFrameSize({ width: layoutEvent.nativeEvent.layout.width, height: layoutEvent.nativeEvent.layout.height })}
      >
        {children}
      </View>
    </RoundedFrameContext.Provider>
  );
}

function insetFromCurve(frame: RoundedFrameShape, distanceToSide: number, distanceToNearerEdge: number) {
  if (distanceToNearerEdge >= frame.radius) return 0;
  const curveDistance = frame.radius - Math.sqrt(frame.radius ** 2 - (frame.radius - distanceToNearerEdge) ** 2);
  return Math.max(0, curveDistance + frame.padding - distanceToSide);
}

type CornerAvoidingViewProps = {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function CornerAvoidingView({ style, children }: CornerAvoidingViewProps) {
  const frame = useContext(RoundedFrameContext);
  const boxRef = useRef<View>(null);
  const [boxFrame, setBoxFrame] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  function measureBox() {
    if (!frame?.frameRef.current || !boxRef.current) return;
    boxRef.current.measureLayout(frame.frameRef.current, (left, top, width, height) => setBoxFrame({ left, top, width, height }));
  }

  const distanceToNearerEdge = frame && boxFrame ? Math.min(boxFrame.top, frame.frameSize.height - boxFrame.top - boxFrame.height) : Infinity;
  const paddingLeft = frame && boxFrame ? insetFromCurve(frame, boxFrame.left, distanceToNearerEdge) : 0;
  const paddingRight = frame && boxFrame ? insetFromCurve(frame, frame.frameSize.width - boxFrame.left - boxFrame.width, distanceToNearerEdge) : 0;

  return (
    <View ref={boxRef} onLayout={measureBox} style={[style, { paddingLeft, paddingRight }]}>
      {children}
    </View>
  );
}
