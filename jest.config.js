/**
 * jest.config.js
 * Jest configuration for Fitbit Intervall-e unit tests.
 *
 * Only the common/ layer (pure logic, no Fitbit runtime imports) is tested
 * at this level. Watch-side app/ modules are excluded because they import
 * Fitbit-specific built-ins (document, haptics, messaging, etc.) that do
 * not exist in a Node.js environment.
 *
 * Run tests with:  npm test
 * Run with coverage: npm test -- --coverage
 */
export default {
  // Transform ES module syntax via Babel before running tests
  transform: {
    "^.+\\.js$": "babel-jest",
  },

  // Only pick up test files from the tests/ directory
  testMatch: ["<rootDir>/tests/**/*.test.js"],

  // Plain Node environment — no browser globals required for logic tests
  testEnvironment: "node",

  // Collect coverage only from the shared logic layer
  collectCoverageFrom: ["common/**/*.js"],

  // Print each test name for easy debugging
  verbose: true,
};
