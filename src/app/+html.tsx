import type { PropsWithChildren } from "react";
import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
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
  // The styles and scripts of the app itself; without them the exported pages stay blank.
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  return (
    <html lang="ja" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: FOCUS_RING_CSS }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
