const js = require("@eslint/js");
const globals = require("globals");
const names = require("./scripts/global-names.json");

/* Scripts of the page share names through window. The list is closed: scripts/check.js refuses a new one. */
const shared = Object.fromEntries(names.map((name) => [name, "writable"]));
const rules = {
  "no-unused-vars": ["error", { caughtErrors: "none", argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
  // storage and the clipboard may be blocked: then the program goes on without them
  "no-empty": ["error", { allowEmptyCatch: true }],
  "no-redeclare": ["error", { builtinGlobals: false }],
  "no-eval": "error",
  "no-implied-eval": "error",
  "no-new-func": "error",
  "no-script-url": "error",
};
module.exports = [
  { ignores: ["dist/", "vendor/", "releases/", "node_modules/", "tests/.tmp/"] },
  js.configs.recommended,
  { rules },
  {
    files: ["src/**/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: { ...globals.browser, ...globals.worker, module: "readonly", ...shared },
    },
  },
  {
    files: ["scripts/**/*.js", "tests/**/*.js", "eslint.config.js"],
    languageOptions: { sourceType: "commonjs", globals: { ...globals.node } },
    // functions given to page.evaluate run in the page and use its elements by their id
    rules: { "no-undef": "off" },
  },
];
