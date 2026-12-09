import js from "@eslint/js";
import globals from "globals";

export default [
  { ignores: ["node_modules/", "coverage/"] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { ...globals.node },
    },
    rules: {
      // Express exige los 4 parámetros del manejador de errores, aunque `next` no se use
      "no-unused-vars": ["error", { argsIgnorePattern: "^next$" }],
      eqeqeq: "error",
      "no-console": "warn",
    },
  },
  {
    files: ["tests/**/*.js"],
    languageOptions: { globals: { ...globals.node, ...globals.jest } },
  },
];
