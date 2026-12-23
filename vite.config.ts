import { createRequire } from "node:module";
import { defineConfig } from "vite-plus";
import { nitro } from "nitro/vite";
import { remix } from "vite-plugin-remix3";

const require = createRequire(import.meta.url);

function nitroPreset() {
  if (process.env.NITRO_PRESET) return process.env.NITRO_PRESET;
  // Deno Deploy sets DENO_DEPLOY=true during GitHub builds and does not set NITRO_PRESET.
  if (process.env.DENO_DEPLOY === "true") return "deno_deploy";
  return "cloudflare_module";
}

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
      preset: nitroPreset(),
      compatibilityDate: "2026-08-03",
    }),
    remix(),
  ],
});
