// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*", "expo-env.d.ts"],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/{Text,InputBox,RemoteImage}.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "react-native", importNames: ["Text"], message: "src/components/ui/Text の Text を使ってください。" },
            { name: "react-native", importNames: ["TextInput"], message: "src/components/ui/InputBox の InputBox を使ってください（フォームの中では TextField、検索では SearchInput）。" },
            { name: "react-native", importNames: ["Image"], message: "src/components/ui/RemoteImage の RemoteImage を使ってください。" },
            { name: "react-native", importNames: ["Button"], message: "src/components/ui/Button の Button を使ってください。" },
          ],
        },
      ],
    },
  },
]);
