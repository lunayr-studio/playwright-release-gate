import { chromium } from "playwright";
import { checkA11y } from "./checks/a11y.js";
import { checkLayout } from "./checks/layout.js";
import { checkInternalLinks } from "./checks/links.js";
import { checkSeo } from "./checks/seo.js";
import type { CheckCategory, CheckIssue, GateOptions, GateResult, ViewportSpec } from "./types.js";

export const DEFAULT_VIEWPORTS: ViewportSpec[] = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

/** Execute all release-gate checks across configured viewports. */
export async function runReleaseGate(options: GateOptions): Promise<GateResult> {
  const viewports = options.viewports ?? DEFAULT_VIEWPORTS;
  const timeoutMs = options.timeoutMs ?? 20000;
  const skipped = new Set<CheckCategory>(options.skipChecks ?? []);
  if (options.skipLinks) {
    skipped.add("links");
  }

  const issues: CheckIssue[] = [];
  const browser = await chromium.launch({ headless: true });
  try {
    for (let i = 0; i < viewports.length; i += 1) {
      const vp = viewports[i];
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      try {
        const response = await page.goto(options.url, { waitUntil: "domcontentloaded", timeout: timeoutMs });
        if (!response || response.status() >= 400) {
          issues.push({
            category: "links",
            severity: "error",
            viewport: vp.name,
            message: `Target URL returned HTTP ${response ? response.status() : "no response"}.`,
          });
          continue;
        }

        if (!skipped.has("layout")) {
          issues.push(...(await checkLayout(page, vp.name)));
        }

        if (i === 0) {
          if (!skipped.has("seo")) {
            issues.push(...(await checkSeo(page, vp.name)));
          }
          if (!skipped.has("a11y")) {
            issues.push(...(await checkA11y(page, vp.name)));
          }
          if (!skipped.has("links")) {
            issues.push(...(await checkInternalLinks(page, options.url, vp.name)));
          }
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }

  const errorCount = issues.filter((issue) => issue.severity === "error").length;
  const warningCount = issues.filter((issue) => issue.severity === "warning").length;

  return {
    url: options.url,
    passed: errorCount === 0,
    errorCount,
    warningCount,
    issues,
  };
}
