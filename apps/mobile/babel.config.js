module.exports = function (api) {
  const isProduction = api.env("production");
  api.cache(() => process.env.NODE_ENV === "production");
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: isProduction
      ? [["transform-remove-console", { exclude: ["error", "warn"] }]]
      : [],
  };
};
