#!/usr/bin/env -S node --no-warnings
import YAML from "yaml";
import { workflow } from "@jlarky/gha-ts/workflow-types";
import { checkout } from "@jlarky/gha-ts/actions";
import { generateWorkflow } from "@jlarky/gha-ts/cli";

const wf = workflow({
  name: "Deploy",
  on: {
    push: { branches: ["main"] },
    workflow_dispatch: {},
  },
  concurrency: {
    group: "deploy-production",
    "cancel-in-progress": false,
  },
  permissions: { contents: "read" },
  jobs: {
    deploy: {
      "runs-on": "ubuntu-latest",
      steps: [
        checkout(),
        {
          uses: "voidzero-dev/setup-vp@v1",
          with: { "node-version": "24", cache: true },
        },
        { run: "vp install" },
        { run: "vp run check" },
        { run: "vp run test" },
        { run: "vp run build" },
        {
          name: "Apply D1 schema",
          run: "pnpm exec wrangler d1 execute DB --remote --file schema.sql --yes",
          env: {
            CLOUDFLARE_API_TOKEN: "${{ secrets.CLOUDFLARE_API_TOKEN }}",
            CLOUDFLARE_ACCOUNT_ID: "${{ secrets.CLOUDFLARE_ACCOUNT_ID }}",
          },
        },
        {
          name: "Deploy Worker",
          run: "pnpm exec wrangler deploy",
          env: {
            CLOUDFLARE_API_TOKEN: "${{ secrets.CLOUDFLARE_API_TOKEN }}",
            CLOUDFLARE_ACCOUNT_ID: "${{ secrets.CLOUDFLARE_ACCOUNT_ID }}",
          },
        },
      ],
    },
  },
});

await generateWorkflow(wf, YAML.stringify, import.meta.url);
