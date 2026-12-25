const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");
const {
  createResolveRequest,
} = require("@softsurgery/mobile-lib/metro-acrobat");

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, "../..");
const abstractionsRoot = path.resolve(
  workspaceRoot,
  "packages/softsurgery-abstractions",
);

const config = getDefaultConfig(projectRoot);

config.watchFolders = [
  path.resolve(workspaceRoot, "packages/api-client"),
  path.resolve(abstractionsRoot, "auth"),
  path.resolve(abstractionsRoot, "contexts"),
  path.resolve(abstractionsRoot, "mobile-components"),
  path.resolve(abstractionsRoot, "mobile-ui"),
  path.resolve(abstractionsRoot, "hooks"),
  path.resolve(abstractionsRoot, "lib"),
  path.resolve(abstractionsRoot, "mobile-form-builder"),
  path.resolve(abstractionsRoot, "mobile-lib"),
  path.resolve(abstractionsRoot, "mobile-hooks"),
  path.resolve(abstractionsRoot, "mobile-monitor"),
  path.resolve(abstractionsRoot, "chat-materials"),
  path.resolve(abstractionsRoot, "map-materials"),
  path.resolve(abstractionsRoot, "notification-materials"),
  path.resolve(abstractionsRoot, "storage-consumer"),
  path.resolve(abstractionsRoot, "x-materials"),
];

config.transformer = {
  ...config.transformer,
  babelTransformerPath: require.resolve("react-native-svg-transformer"),
};

config.resolver = {
  ...config.resolver,
  nodeModulesPaths: [
    path.resolve(projectRoot, "node_modules"),
    path.resolve(workspaceRoot, "node_modules"),
  ],
  resolveRequest: createResolveRequest({
    projectRoot,
    singletonPackages: ["react-i18next", "i18next"],
  }),
  extraNodeModules: {
    "api-client": path.resolve(workspaceRoot, "packages/api-client"),
    "@softsurgery/auth": path.resolve(abstractionsRoot, "auth"),
    "@softsurgery/contexts": path.resolve(abstractionsRoot, "contexts"),
    "@softsurgery/mobile-components": path.resolve(
      abstractionsRoot,
      "mobile-components",
    ),
    "@softsurgery/mobile-ui": path.resolve(abstractionsRoot, "mobile-ui"),
    "@softsurgery/hooks": path.resolve(abstractionsRoot, "hooks"),
    "@softsurgery/lib": path.resolve(abstractionsRoot, "lib"),
    "@softsurgery/mobile-form-builder": path.resolve(
      abstractionsRoot,
      "mobile-form-builder",
    ),
    "@softsurgery/mobile-lib": path.resolve(abstractionsRoot, "mobile-lib"),
    "@softsurgery/mobile-hooks": path.resolve(abstractionsRoot, "mobile-hooks"),
    "@softsurgery/mobile-monitor": path.resolve(
      abstractionsRoot,
      "mobile-monitor",
    ),
    "@softsurgery/chat-materials": path.resolve(
      abstractionsRoot,
      "chat-materials",
    ),
    "@softsurgery/map-materials": path.resolve(
      abstractionsRoot,
      "map-materials",
    ),
    "@softsurgery/notification-materials": path.resolve(
      abstractionsRoot,
      "notification-materials",
    ),
    "@softsurgery/storage-consumer": path.resolve(
      abstractionsRoot,
      "storage-consumer",
    ),
    "@softsurgery/x-materials": path.resolve(
      abstractionsRoot,
      "x-materials",
    ),
  },
  assetExts: config.resolver.assetExts.filter((ext) => ext !== "svg"),
  sourceExts: [...config.resolver.sourceExts, "svg"],
};

module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
