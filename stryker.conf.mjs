export default {
  testRunner: "mocha",
  ignorePatterns: ["**", "!src/**/*.js"],
  testFiles: ["src/**/*.test.js"],
  thresholds: {
    high: 80,
    low: 60,
    break: 60,
  },
  reporters: ["progress"],
};
