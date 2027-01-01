// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
const sonarjs = require("eslint-plugin-sonarjs");
const importAlias = require("@limegrass/eslint-plugin-import-alias");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", ".expo/*", "expo-env.d.ts"],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    plugins: { sonarjs },
    rules: {
      "max-depth": ["error", 3],
      "no-nested-ternary": "error",
      "no-lonely-if": "error",
      "no-else-return": "error",
      "no-await-in-loop": "error",
      "sonarjs/cognitive-complexity": ["error", 15],
      "sonarjs/no-collapsible-if": "error",
      "sonarjs/no-nested-switch": "error",
      "sonarjs/prefer-single-boolean-return": "error",
      "sonarjs/no-redundant-boolean": "error",
      "sonarjs/no-inverted-boolean-check": "error",
      "sonarjs/no-identical-conditions": "error",
      "sonarjs/no-duplicated-branches": "error",
      "sonarjs/no-all-duplicated-branches": "error",
      "sonarjs/no-gratuitous-expressions": "error",
      "sonarjs/no-redundant-jump": "error",
      "sonarjs/no-identical-functions": "error",
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/prefer-optional-chain": "error",
      "react/no-unused-prop-types": "error",
    },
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
            { name: "expo-image", message: "src/components/ui/RemoteImage の RemoteImage を使ってください。" },
          ],
        },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    plugins: { "@limegrass/import-alias": importAlias },
    rules: {
      "@limegrass/import-alias/import-alias": ["error", { relativeImportOverrides: [{ path: ".", depth: 0 }] }],
    },
  },
]);
