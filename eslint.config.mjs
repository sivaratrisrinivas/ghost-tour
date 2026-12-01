import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // .kiro/steering/design.md: icons are inline SVG in src/components/Icon.tsx, never a library.
  {
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["lucide-react", "react-icons", "react-icons/*", "@heroicons/*", "@phosphor-icons/*"], message: "Use inline SVG in src/components/Icon.tsx (design.md)." }] },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
