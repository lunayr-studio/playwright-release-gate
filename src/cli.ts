#!/usr/bin/env node
import fs from "node:fs";
import { runReleaseGate } from "./runner.js";
import type { CheckCategory, GateResult } from "./types.js";

const VALID_CHECKS = new Set<CheckCategory>(["seo", "layout", "a11y", "links"]);
const USAGE =
  "Usage: playwright-release-gate --url <https://example.com> [--json] [--skip-links] [--skip-checks seo,a11y]";

function parseArgs(argv: string[]): {
  url: string;
  json: boolean;
  skipLinks: boolean;
  skipChecks: CheckCategory[];
} {
  let url = "";
  let json = false;
  let skipLinks = false;
  const skipChecks: CheckCategory[] = [];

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
    } else if (arg === "--skip-checks" && argv[i + 1]) {
      for (const raw of argv[i + 1].split(",")) {
        const trimmed = raw.trim() as CheckCategory;
        if (VALID_CHECKS.has(trimmed)) {
          skipChecks.push(trimmed);
        }
      }
      i += 1;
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
  return { url, json, skipLinks, skipChecks };
}

function appendGitHubStepSummary(result: GateResult): void {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) {
    return;
  }
  const lines = [
    `### Playwright Release Gate: ${result.passed ? "PASS" : "FAIL"}`,
    "",
    `- **Target:** ${result.url}`,
    `- **Errors:** ${result.errorCount} | **Warnings:** ${result.warningCount}`,
    "",
  ];
  if (result.issues.length > 0) {
    lines.push("| Severity | Category | Viewport | Message |", "|---|---|---|---|");
    for (const issue of result.issues) {
      lines.push(`| ${issue.severity} | ${issue.category} | ${issue.viewport} | ${issue.message} |`);
    }
    lines.push("");
  }
  fs.appendFileSync(summaryPath, lines.join("\n"), "utf8");
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const result = await runReleaseGate({
    url: args.url,
    skipLinks: args.skipLinks,
    skipChecks: args.skipChecks,
  });

  appendGitHubStepSummary(result);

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
