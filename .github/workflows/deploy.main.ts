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
          name: "Deploy to Cloudflare",
          env: {
            CLOUDFLARE_API_TOKEN: "${{ secrets.CLOUDFLARE_API_TOKEN }}",
            CLOUDFLARE_ACCOUNT_ID: "${{ secrets.CLOUDFLARE_ACCOUNT_ID }}",
          },
          run: 'if [ -z "$CLOUDFLARE_API_TOKEN" ]; then echo "CLOUDFLARE_API_TOKEN is not set; skipping Cloudflare deploy."; exit 0; fi\npnpm exec wrangler d1 execute DB --remote --file schema.sql --yes\npnpm exec wrangler deploy',
        },
      ],
    },
  },
});

await generateWorkflow(wf, YAML.stringify, import.meta.url);
