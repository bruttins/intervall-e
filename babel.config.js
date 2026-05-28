/**
 * babel.config.js
 * Transpiles ES module syntax (import/export) to CommonJS so Jest can run
 * the shared common/ modules in a plain Node.js environment without a
 * Fitbit runtime.
 *
 * IMPORTANT: The `modules: "commonjs"` transform is scoped to the "test"
 * environment only. The Fitbit SDK build uses Rollup which requires ES module
 * syntax to remain intact — adding CommonJS transforms globally would break
 * the fitbit-build step.
 */
export default {
  env: {
    test: {
      presets: [
        [
          "@babel/preset-env",
          {
            targets: { node: "current" },
            modules: "commonjs",
          },
        ],
      ],
    },
  },
};
