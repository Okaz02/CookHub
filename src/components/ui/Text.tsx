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

const LONG_PHRASE_LENGTH = 9;
const SCRIPT_CHANGE = /\p{sc=Hira}[\p{sc=Han}\p{sc=Kana}]|\p{sc=Han}\p{sc=Kana}|\p{sc=Kana}\p{sc=Han}/u;

const cutAt = (text: string, ends: number[]) => [0, ...ends].map((start, index) => text.slice(start, ends[index]));

// Either model alone sometimes ends a piece inside a word (だい|こん), so both have to agree.
function phrasesIn(text: string): string[] {
  const phraseEnds = new Set(phraseParser.parseBoundaries(text));
  return cutAt(text, wordParser.parseBoundaries(text).filter((end) => phraseEnds.has(end)));
}

// A narrow card has no room for 塩分ひかえめ肉じゃが in one line, and the browser alone would break it at any letter.
function cutLongPhrase(phrase: string): string[] {
  if (phrase.length < LONG_PHRASE_LENGTH) return [phrase];
  return cutAt(phrase, wordParser.parseBoundaries(phrase).filter((end) => SCRIPT_CHANGE.test(phrase.slice(end - 1, end + 1))));
}

function breakBetweenPhrases(text: string): ReactNode {
  const namesBetweenSlashes = text.match(/[^／]*／|[^／]+/g) ?? [];
  const pieces = namesBetweenSlashes.flatMap(phrasesIn).flatMap(cutLongPhrase);
  return pieces.flatMap((piece, index) => (index === 0 ? [piece] : [<wbr key={index} />, piece]));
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
