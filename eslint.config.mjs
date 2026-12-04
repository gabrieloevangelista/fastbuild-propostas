import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Configurações e rascunho vêm do navegador depois da montagem: o setState no efeito é intencional.
      "react-hooks/set-state-in-effect": "off",
      // Imagens são data URLs ou arquivos locais pequenos; o next/image não ajuda aqui.
      "@next/next/no-img-element": "off",
      // Redirecionamento para /login precisa recarregar a página para o cookie valer.
      "@next/next/no-location-assign-relative-destination": "off",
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
