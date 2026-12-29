import type { Page } from "playwright";
import type { CheckIssue } from "../types.js";

/** Verify foundational accessibility invariants (img alt, h1, accessible names). */
export async function checkA11y(page: Page, viewport: string): Promise<CheckIssue[]> {
  const findings = await page.evaluate(() => {
    const missingAlt = document.querySelectorAll("img:not([alt])").length;
    const h1Count = document.querySelectorAll("h1").length;

    let unlabeledInteractive = 0;
    for (const el of Array.from(document.querySelectorAll("a, button"))) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") {
        continue;
      }
      const text = (el.textContent ?? "").trim();
      const aria = (el.getAttribute("aria-label") ?? "").trim();
      const title = (el.getAttribute("title") ?? "").trim();
      const imgAlt = el.querySelector("img[alt]")?.getAttribute("alt")?.trim() ?? "";
      if (!text && !aria && !title && !imgAlt) {
        unlabeledInteractive += 1;
      }
    }

    return { missingAlt, h1Count, unlabeledInteractive };
  });

  const issues: CheckIssue[] = [];
  if (findings.missingAlt > 0) {
    issues.push({
      category: "a11y",
      severity: "error",
      viewport,
      message: `${findings.missingAlt} <img> element(s) missing alt attribute.`,
    });
  }
  if (findings.h1Count === 0) {
    issues.push({ category: "a11y", severity: "error", viewport, message: "Missing <h1> heading on page." });
  } else if (findings.h1Count > 1) {
    issues.push({
      category: "a11y",
      severity: "warning",
      viewport,
      message: `Multiple <h1> headings found (${findings.h1Count}).`,
    });
  }
  if (findings.unlabeledInteractive > 0) {
    issues.push({
      category: "a11y",
      severity: "error",
      viewport,
      message: `${findings.unlabeledInteractive} visible link/button element(s) without accessible label.`,
    });
  }
  return issues;
}
