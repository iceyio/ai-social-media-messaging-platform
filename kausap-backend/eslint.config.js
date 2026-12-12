import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "uploads", "prisma/migrations", ".agents", ".claude", ".cursor", ".devin"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: {
      // Route handlers return Promise<any> by convention; tsc strict covers real typing.
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unused-vars": ["error", { caughtErrors: "none", argsIgnorePattern: "^_" }],
    },
  },
);
