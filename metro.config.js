const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// budoux's main file also loads an HTML parser and other languages (0.9 MB); Text.tsx only needs its Japanese parser.
config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.originModulePath.includes("/budoux/") && /html_processor|\/(th|zh-han[st])\.js$/.test(moduleName)
    ? { type: "empty" }
    : context.resolveRequest(context, moduleName, platform);

module.exports = config;
