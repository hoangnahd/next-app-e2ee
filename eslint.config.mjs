import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    rules: {
      "typescript-eslint/no-require-imports": "off", // Disable the rule
      "@typescript-eslint/no-unused-vars": [
        "error",
        { varsIgnorePattern: "^_" } // Ignore variables that start with _
      ],
    },
  },
];

export default eslintConfig;
