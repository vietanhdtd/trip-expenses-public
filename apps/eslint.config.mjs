import { fixupPluginRules } from "@eslint/compat"
import js from "@eslint/js"
import tsParser from "@typescript-eslint/parser"
import tsPlugin from "@typescript-eslint/eslint-plugin"
import globals from "globals"
import importPlugin from "eslint-plugin-import"
import reactPlugin from "eslint-plugin-react"
import reactNativePlugin from "eslint-plugin-react-native"
import reactotronPlugin from "eslint-plugin-reactotron"

export default [
  {
    linterOptions: {
      reportUnusedDisableDirectives: false,
    },
  },
  {
    ignores: ["node_modules/**", ".expo/**", "dist/**", "build/**", "coverage/**"],
  },
  js.configs.recommended,
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: "module",
      },
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.jest,
        __DEV__: "readonly",
      },
    },
    plugins: {
      "@typescript-eslint": tsPlugin,
      import: fixupPluginRules(importPlugin),
      react: fixupPluginRules(reactPlugin),
      "react-native": fixupPluginRules(reactNativePlugin),
      reactotron: fixupPluginRules(reactotronPlugin),
    },
    settings: {
      react: {
        pragma: "React",
        version: "detect",
      },
    },
    rules: {
      ...tsPlugin.configs.recommended.rules,
      ...reactPlugin.configs.recommended.rules,
      ...reactNativePlugin.configs.all.rules,

      "@typescript-eslint/ban-ts-comment": 0,
      "@typescript-eslint/explicit-function-return-type": 0,
      "@typescript-eslint/explicit-member-accessibility": 0,
      "@typescript-eslint/explicit-module-boundary-types": 0,
      "@typescript-eslint/member-delimiter-style": 0,
      "@typescript-eslint/no-empty-interface": 0,
      "@typescript-eslint/no-empty-object-type": 0,
      "@typescript-eslint/no-explicit-any": 0,
      "@typescript-eslint/no-var-requires": 0,
      "@typescript-eslint/no-require-imports": 0,
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
        },
      ],

      "comma-dangle": 0,
      "multiline-ternary": 0,
      "no-undef": 0,
      "no-unused-vars": 0,
      "no-use-before-define": 0,
      "no-empty": 0,
      "no-global-assign": 0,
      quotes: 0,
      "space-before-function-paren": 0,

      "react-native/no-raw-text": 0,
      "react-native/no-single-element-style-arrays": "warn",
      "react/no-unescaped-entities": 0,
      "react/prop-types": 0,
      "reactotron/no-tron-in-production": "error",
    },
  },
]
