import type { Page } from "playwright";
import type { CheckIssue } from "../types.js";

/** Detect horizontal overflow and overlapping interactive elements in header/nav. */
export async function checkLayout(page: Page, viewport: string): Promise<CheckIssue[]> {
  const findings = await page.evaluate(() => {
    const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
    const elements = Array.from(document.querySelectorAll("header a, header button, nav a, nav button"));

    interface Box {
      el: Element;
      label: string;
      left: number;
      top: number;
      right: number;
      bottom: number;
    }

    const boxes: Box[] = [];
    for (const el of elements) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        continue;
      }
      boxes.push({
        el,
        label: (el.textContent ?? "").trim().slice(0, 32) || el.tagName.toLowerCase(),
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
      });
    }

    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const a = boxes[i];
        const b = boxes[j];
        if (a.el.contains(b.el) || b.el.contains(a.el)) {
          continue;
        }
        const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (xOverlap > 2 && yOverlap > 2) {
          overlaps.push(`"${a.label}" overlaps "${b.label}"`);
        }
      }
    }

    return { overflowPx, overlaps };
  });

  const issues: CheckIssue[] = [];
  if (findings.overflowPx > 2) {
    issues.push({
      category: "layout",
      severity: "error",
      viewport,
      message: `Horizontal overflow detected (${findings.overflowPx}px wider than viewport).`,
    });
  }
  for (const overlap of findings.overlaps) {
    issues.push({
      category: "layout",
      severity: "error",
      viewport,
      message: `Header/nav overlap: ${overlap}.`,
    });
  }
  return issues;
}
