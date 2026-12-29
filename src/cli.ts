#!/usr/bin/env node
import { runReleaseGate } from "./runner.js";

const USAGE = "Usage: playwright-release-gate --url <https://example.com> [--json] [--skip-links]";

function parseArgs(argv: string[]): { url: string; json: boolean; skipLinks: boolean } {
  let url = "";
  let json = false;
  let skipLinks = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      console.log(USAGE);
      process.exit(0);
    } else if (arg === "--url" && argv[i + 1]) {
      url = argv[i + 1];
      i += 1;
    } else if (arg === "--json") {
      json = true;
    } else if (arg === "--skip-links") {
      skipLinks = true;
    }
  }

  if (!url) {
    console.error(USAGE);
    process.exit(2);
  }
  try {
    new URL(url);
  } catch {
    console.error(`Invalid URL: ${url}`);
    process.exit(2);
  }
  return { url, json, skipLinks };
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const result = await runReleaseGate({ url: args.url, skipLinks: args.skipLinks });

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Release Gate: ${result.url}`);
    console.log(`Status: ${result.passed ? "PASS" : "FAIL"} (${result.errorCount} errors, ${result.warningCount} warnings)`);
    for (const issue of result.issues) {
      console.log(`  [${issue.severity.toUpperCase()}][${issue.category}][${issue.viewport}] ${issue.message}`);
    }
  }

  process.exit(result.passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
