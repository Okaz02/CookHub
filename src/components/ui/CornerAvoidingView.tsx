import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from "react";
import { View, type StyleProp, type ViewInstance, type ViewStyle } from "react-native";
import { radii, spacing } from "../../theme";

type RoundedFrameShape = {
  frameRef: RefObject<ViewInstance | null>;
  frameSize: { width: number; height: number };
};

export const RoundedFrameContext = createContext<RoundedFrameShape | null>(null);

function insetFromCurve(distanceToSide: number, distanceToNearerEdge: number) {
  if (distanceToNearerEdge >= radii.box) return 0;
  const curveDistance = radii.box - Math.sqrt(radii.box ** 2 - (radii.box - distanceToNearerEdge) ** 2);
  return Math.max(0, curveDistance + spacing.md - distanceToSide);
}

type Props = {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function CornerAvoidingView({ style, children }: Props) {
  const frame = useContext(RoundedFrameContext);
  const boxRef = useRef<ViewInstance>(null);
  const [boxFrame, setBoxFrame] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  function measureBox() {
    if (!frame?.frameRef.current || !boxRef.current) return;
    boxRef.current.measureLayout(frame.frameRef.current, (left, top, width, height) => setBoxFrame({ left, top, width, height }));
  }

  const distanceToNearerEdge = frame && boxFrame ? Math.min(boxFrame.top, frame.frameSize.height - boxFrame.top - boxFrame.height) : Infinity;
  const paddingLeft = frame && boxFrame ? insetFromCurve(boxFrame.left, distanceToNearerEdge) : 0;
  const paddingRight = frame && boxFrame ? insetFromCurve(frame.frameSize.width - boxFrame.left - boxFrame.width, distanceToNearerEdge) : 0;

  return (
    <View ref={boxRef} onLayout={measureBox} style={[style, { paddingLeft, paddingRight }]}>
      {children}
    </View>
  );
}
