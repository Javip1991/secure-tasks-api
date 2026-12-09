export default {
  testEnvironment: "node",
  transform: {},
  setupFiles: ["<rootDir>/tests/setup-env.js"],
  testTimeout: 15000,
  collectCoverageFrom: ["src/**/*.js", "!src/server.js"],
};
