#!/usr/bin/env -S node --no-warnings
import YAML from "yaml";
import { workflow } from "@jlarky/gha-ts/workflow-types";
import { checkout } from "@jlarky/gha-ts/actions";
import { generateWorkflow } from "@jlarky/gha-ts/cli";

const wf = workflow({
  name: "CI",
  on: {
    push: { branches: ["main"] },
    pull_request: {},
  },
  jobs: {
    ci: {
      "runs-on": "ubuntu-latest",
      steps: [
        checkout(),
        {
          uses: "voidzero-dev/setup-vp@v1",
          with: { "node-version": "24", cache: true },
        },
        { run: "vp install" },
        {
          name: "Check generated workflows are in sync",
          run: 'for f in .github/workflows/*.main.ts; do node "$f"; done\ngit diff --exit-code .github/workflows/',
        },
        { run: "vp run check" },
        { run: "vp run test" },
        { run: "vp run build" },
        {
          name: "Verify Cloudflare Workers build output",
          run: "grep cloudflare-module .output/nitro.json && test -f .output/server/index.mjs && test -f .output/server/wrangler.json",
        },
        {
          name: "Verify Deno Deploy build output",
          run: "NITRO_PRESET=deno_deploy vp run build && grep deno-deploy .output/nitro.json && test -f .output/server/index.ts",
        },
      ],
    },
  },
});

await generateWorkflow(wf, YAML.stringify, import.meta.url);
