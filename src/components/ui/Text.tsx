import { Children, type ReactNode } from "react";
import { Platform, StyleSheet, Text as NativeText, type TextProps, type TextStyle } from "react-native";
import { jaModel, jaWordModel, Parser } from "budoux";
import { textStyles } from "@/theme";

type Props = TextProps & {
  // Left out only for text inside another Text, which keeps the outer look.
  preset?: keyof typeof textStyles;
};

const phraseParser = new Parser(jaModel);
const wordParser = new Parser(jaWordModel);

// Either model alone sometimes ends a piece inside a word (だい|こん), so both have to agree.
function breakBetweenPhrases(text: string): ReactNode {
  const wordEnds = new Set(wordParser.parseBoundaries(text));
  const phraseEnds = phraseParser.parseBoundaries(text).filter((end) => wordEnds.has(end));
  if (phraseEnds.length === 0) return text;
  return [0, ...phraseEnds].flatMap((start, index) => {
    const phrase = text.slice(start, phraseEnds[index]);
    return index === 0 ? [phrase] : [<wbr key={start} />, phrase];
  });
}

function breakContent(content: ReactNode): ReactNode {
  const parts = Children.toArray(content);
  const isOnlyText = parts.every((part) => typeof part === "string" || typeof part === "number");
  if (isOnlyText) return breakBetweenPhrases(parts.join(""));
  return Children.map(content, (part) => (typeof part === "string" ? breakBetweenPhrases(part) : part));
}

export function Text({ preset, style, children, ...textProps }: Props) {
  const breaksAtPhrases = Platform.OS === "web" && textProps.numberOfLines !== 1;
  return (
    <NativeText style={[styles.wrapping, preset && textStyles[preset], style]} lineBreakStrategyIOS="push-out" {...textProps}>
      {breaksAtPhrases ? breakContent(children) : children}
    </NativeText>
  );
}

const styles = StyleSheet.create({
  // In the browser, lines break only at the <wbr> between phrases, or inside a phrase longer than the line.
  wrapping: Platform.select({ web: { wordBreak: "keep-all", wordWrap: "anywhere", textWrap: "pretty" } as TextStyle, default: {} }),
});
