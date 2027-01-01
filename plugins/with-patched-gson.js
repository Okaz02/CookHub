const { withProjectBuildGradle } = require("expo/config-plugins");

// @expo/log-box asks for gson 2.8.6, which has CVE-2022-25647. Remove this once it asks for 2.8.9 or later.
const GRADLE_RULE = `
allprojects {
  configurations.configureEach {
    resolutionStrategy.eachDependency { details ->
      if (details.requested.group == "com.google.code.gson" && details.requested.name == "gson" && details.requested.version == "2.8.6") {
        details.useVersion("2.8.9")
      }
    }
  }
}
`;

module.exports = function withPatchedGson(config) {
  return withProjectBuildGradle(config, (gradleConfig) => {
    if (!gradleConfig.modResults.contents.includes(GRADLE_RULE)) gradleConfig.modResults.contents += GRADLE_RULE;
    return gradleConfig;
  });
};
