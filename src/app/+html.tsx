import type { PropsWithChildren } from "react";
import { ScrollViewStyleReset } from "expo-router/html";
import { colors } from "../theme";

// Replaces the browser's black focus ring with the theme color, on the input
// itself or on the bordered box that wraps it.
const FOCUS_RING_CSS = `
input:focus, textarea:focus {
  outline: none;
  border-color: ${colors.dustyRose} !important;
}
div:has(> input:focus), div:has(> textarea:focus) {
  border-color: ${colors.dustyRose} !important;
}
`;

export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="ja">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: FOCUS_RING_CSS }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
