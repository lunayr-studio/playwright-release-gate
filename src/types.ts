export interface ViewportSpec {
  name: string;
  width: number;
  height: number;
}

export type IssueSeverity = "error" | "warning";

export interface CheckIssue {
  category: "seo" | "layout" | "a11y" | "links";
  severity: IssueSeverity;
  viewport: string;
  message: string;
}

export interface GateOptions {
  url: string;
  viewports?: ViewportSpec[];
  skipLinks?: boolean;
  timeoutMs?: number;
}

export interface GateResult {
  url: string;
  passed: boolean;
  errorCount: number;
  warningCount: number;
  issues: CheckIssue[];
}
