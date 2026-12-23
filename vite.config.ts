import { createRequire } from "node:module";
import { defineConfig } from "vite-plus";
import { nitro } from "nitro/vite";
import { remix } from "vite-plugin-remix3";

const require = createRequire(import.meta.url);

export default defineConfig({
  resolve: {
    alias: {
      // Workers crash if tslib resolves to the CJS build used by @peculiar/x509.
      tslib: require.resolve("tslib/tslib.es6.mjs"),
    },
  },
  server: { host: "localhost", port: 4576 },
  staged: { "*": "vp check --fix" },
  fmt: {},
  lint: {
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  plugins: [
    nitro({
      // Deno Deploy still builds with NITRO_PRESET=deno_deploy until that app is retired.
      preset: process.env.NITRO_PRESET ?? "cloudflare_module",
      compatibilityDate: "2026-08-03",
    }),
    remix(),
  ],
});
