import type { Page } from "playwright";
import type { CheckIssue } from "../types.js";

/** Verify essential SEO and OpenGraph metadata on the loaded page. */
export async function checkSeo(page: Page, viewport: string): Promise<CheckIssue[]> {
  const data = await page.evaluate(() => {
    const getMeta = (selector: string): string =>
      document.querySelector(selector)?.getAttribute("content")?.trim() ?? "";

    return {
      lang: document.documentElement.getAttribute("lang")?.trim() ?? "",
      title: document.title.trim(),
      description: getMeta('meta[name="description"]'),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href")?.trim() ?? "",
      ogTitle: getMeta('meta[property="og:title"]'),
      ogDescription: getMeta('meta[property="og:description"]'),
    };
  });

  const issues: CheckIssue[] = [];
  if (!data.lang) {
    issues.push({ category: "seo", severity: "error", viewport, message: "Missing <html lang> attribute." });
  }
  if (!data.title) {
    issues.push({ category: "seo", severity: "error", viewport, message: "Missing or empty <title>." });
  }
  if (!data.description) {
    issues.push({ category: "seo", severity: "error", viewport, message: 'Missing <meta name="description">.' });
  }
  if (!data.canonical) {
    issues.push({ category: "seo", severity: "warning", viewport, message: 'Missing <link rel="canonical">.' });
  }
  if (!data.ogTitle) {
    issues.push({ category: "seo", severity: "warning", viewport, message: 'Missing <meta property="og:title">.' });
  }
  if (!data.ogDescription) {
    issues.push({ category: "seo", severity: "warning", viewport, message: 'Missing <meta property="og:description">.' });
  }
  return issues;
}
