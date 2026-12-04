import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chromium para gerar o PDF roda como pacote externo na função da Vercel.
  serverExternalPackages: ["@sparticuz/chromium", "puppeteer-core"],
  outputFileTracingIncludes: {
    "/api/pdf": ["./node_modules/@sparticuz/chromium/bin/**", "./public/brand/**", "./public/fonts/**"],
  },
};

export default nextConfig;
