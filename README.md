# playwright-release-gate

Pre-deploy Playwright CI gate for catching **layout overlaps**, **horizontal overflow**, **broken internal links**, **missing SEO/OpenGraph metadata**, and **foundational accessibility regressions** across desktop (`1440x900`) and mobile (`390x844`) viewports.

---

```mermaid
flowchart TD
    A[Pull Request / Release] --> B[playwright-release-gate Action]
    B --> C1[a11y.ts]
    B --> C2[layout.ts]
    B --> C3[links.ts]
    B --> C4[seo.ts]
    C1 & C2 & C3 & C4 --> D{All Checks Pass?}
    D -- Yes --> E[Pass Gate · Allow Release]
    D -- No --> F[Fail Gate · Exit Code 1]
```

## Drop-In GitHub Action (`@v1`)

```yaml
name: Release Gate

on:
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Run Playwright Release Gate
        uses: lunayr-studio/playwright-release-gate@v1
        with:
          url: https://your-staging-url.example.com
```

When running inside GitHub Actions, findings are automatically written to `$GITHUB_STEP_SUMMARY` as a Markdown table.

## Sample Output

Passing run:

```text
$ node dist/src/cli.js --url http://127.0.0.1:4173/demo.html
Release Gate: http://127.0.0.1:4173/demo.html
Status: PASS (0 errors, 0 warnings)
```

Failing run (catching real regressions before deploy):

```text
$ node dist/src/cli.js --url https://staging.example.com
Release Gate: https://staging.example.com
Status: FAIL (4 errors, 1 warnings)
  [ERROR][layout][mobile] Horizontal overflow detected (42px wider than viewport).
  [ERROR][layout][mobile] Header/nav overlap: "Pricing" overlaps "Contact".
  [ERROR][seo][desktop] Missing <meta name="description">.
  [WARNING][seo][desktop] Missing <meta property="og:title">.
  [ERROR][links][desktop] Broken internal link https://staging.example.com/old-page returned HTTP 404.
```

## Checks, Thresholds & Overrides

| Check Key | Severity | What It Verifies | Threshold |
|---|---|---|---|
| `layout` | `error` | Horizontal overflow and overlapping visible `header` / `nav` interactive elements (desktop + mobile, ignoring parent/child containment) | Overflow `> 2px`, overlap `> 2px` |
| `seo` | `error` / `warning` | `<html lang>`, `<title>`, `<meta name="description">` (`error`); `<link rel="canonical">`, `og:title`, `og:description` (`warning`) | Required non-empty |
| `a11y` | `error` / `warning` | Missing `img[alt]`, missing `<h1>`, unlabeled visible links/buttons (`error`); multiple `<h1>` tags (`warning`) | Zero unlabeled / missing |
| `links` | `error` | Up to 50 unique same-origin `<a href>` targets using `HEAD` (with `GET` fallback on `405`/`501`) | Fails on HTTP `>= 400` |

## Quickstart (CLI)

```bash
npm install
npx playwright install chromium
npm run build
node dist/src/cli.js --url https://example.com
```

### CLI Options & Exit Codes

- `--url <url>` (required): Target page URL to audit
- `--json`: Output machine-readable JSON report instead of text summary
- `--skip-links`: Shortcut to skip `links` check
- `--skip-checks <list>`: Comma-separated check keys to skip (e.g. `--skip-checks seo,a11y`)
- `--help`, `-h`: Print usage information

Exit codes: `0` (zero errors), `1` (one or more errors), `2` (invalid CLI arguments).

## Project Structure

```text
src/
  cli.ts           # CLI entrypoint, URL validation, and $GITHUB_STEP_SUMMARY writer
  runner.ts        # Multi-viewport Playwright orchestrator
  types.ts         # Shared report, check category, and issue types
  checks/
    a11y.ts        # Foundational accessibility checks
    layout.ts      # Overflow and header/nav overlap detection
    links.ts       # Same-origin link status verification
    seo.ts         # HTML & OpenGraph metadata checks
tests/
  gate.test.ts     # End-to-end fixture server tests
  fixtures/
    demo.html      # Local fixture used to dogfood the gate in CI
action.yml         # Composite GitHub Action definition
CHANGELOG.md       # Release history
```

## License

MIT - [LUNAYR Studio](https://lunayr.fr)

## Lunayr Studio Reference Stack

Part of the open-source engineering portfolio maintained by [Lunayr Studio](https://lunayr.fr):

| Repository | Stack | Focus |
| :--- | :--- | :--- |
| [`spring-nextjs-lockstep`](https://github.com/lunayr-studio/spring-nextjs-lockstep) | Java 21 · Spring Boot · Next.js · OpenAPI | Type-safe full-stack contract sync & drift prevention |
| [`angular-spring-enterprise-starter`](https://github.com/lunayr-studio/angular-spring-enterprise-starter) | Java 21 · Spring Boot 3.4 · Angular | Enterprise patterns: RFC 7807 `ProblemDetail`, MDC correlation IDs, HTTP interceptors |
| [`playwright-release-gate`](https://github.com/lunayr-studio/playwright-release-gate) | TypeScript · Playwright · GitHub Actions | Reusable CI release gate for `a11y`, `layout`, `links`, and `seo` |
| [`async-llm-worker-kit`](https://github.com/lunayr-studio/async-llm-worker-kit) | Python · Async Worker · Docker | Queue-backed asynchronous LLM job processing with decoupled API & worker |
