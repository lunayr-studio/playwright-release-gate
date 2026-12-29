import type { Page } from "playwright";
import type { CheckIssue } from "../types.js";

/** Verify same-origin anchor links return HTTP < 400 (HEAD first, GET fallback on 405/501). */
export async function checkInternalLinks(page: Page, baseUrl: string, viewport: string): Promise<CheckIssue[]> {
  const origin = new URL(baseUrl).origin;
  const hrefs = await page.evaluate(() =>
    Array.from(document.querySelectorAll("a[href]"))
      .map((el) => el.getAttribute("href") ?? "")
      .filter((href) => href && !href.startsWith("#") && !href.startsWith("mailto:") && !href.startsWith("tel:") && !href.startsWith("javascript:"))
  );

  const uniqueSameOrigin = new Set<string>();
  for (const raw of hrefs) {
    try {
      const resolved = new URL(raw, baseUrl);
      if (resolved.origin === origin) {
        resolved.hash = "";
        uniqueSameOrigin.add(resolved.toString());
      }
    } catch {
      // Ignore malformed URIs here; handled separately if needed.
    }
    if (uniqueSameOrigin.size >= 50) {
      break;
    }
  }

  const issues: CheckIssue[] = [];
  for (const target of uniqueSameOrigin) {
    try {
      let res = await page.request.head(target, { timeout: 10000 });
      if (res.status() === 405 || res.status() === 501) {
        res = await page.request.get(target, { timeout: 10000 });
      }
      if (res.status() >= 400) {
        issues.push({
          category: "links",
          severity: "error",
          viewport,
          message: `Broken internal link ${target} returned HTTP ${res.status()}.`,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      issues.push({
        category: "links",
        severity: "error",
        viewport,
        message: `Failed requesting internal link ${target}: ${msg}`,
      });
    }
  }
  return issues;
}
