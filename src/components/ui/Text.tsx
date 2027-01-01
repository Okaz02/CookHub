import { Text as NativeText, type TextProps } from "react-native";
import { textStyles } from "../../theme";

type Props = TextProps & {
  // Left out only for text inside another Text, which keeps the outer look.
  preset?: keyof typeof textStyles;
};

export function Text({ preset, style, ...textProps }: Props) {
  return <NativeText style={[preset && textStyles[preset], style]} {...textProps} />;
}
