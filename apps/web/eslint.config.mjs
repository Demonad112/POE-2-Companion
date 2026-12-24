import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Clickable elements use real buttons (or links): they come with focus, Enter/Space and a role. A <dialog> may
    // take a click on its own backdrop, as long as it also has a Close button.
    files: ["src/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "JSXOpeningElement[name.type='JSXIdentifier'][name.name=/^(?!(button|a|input|select|textarea|summary|label|option|dialog)$)[a-z]/] > JSXAttribute[name.name=/^on(Click|DoubleClick)$/]",
          message: "Put the click on a <button> (or a link with an href), not on a plain element.",
        },
        {
          selector:
            "JSXOpeningElement[name.type='JSXIdentifier'][name.name!='button'] > JSXAttribute[name.name='role'][value.value='button']",
          message: 'Use a <button>, not role="button".',
        },
        {
          selector: "JSXOpeningElement[name.name='a']:not(:has(> JSXAttribute[name.name='href'])) > JSXAttribute[name.name='onClick']",
          message: "An <a> without an href is not a link: use a <button>.",
        },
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
    // Node helper relocated from the source repo's scripts/ (not React code; its `use…` names are not hooks).
    "e2e/lib/**",
    // PoB2 browser engine, unpacked from a pinned disco-pob-calc release (scripts/fetch-pob-calc.mjs); not our source.
    "public/pob-calc/**",
  ]),
]);

export default eslintConfig;
