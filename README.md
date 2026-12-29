# playwright-release-gate

Pre-deploy Playwright CI gate for catching **layout overlaps**, **horizontal overflow**, **broken internal links**, **missing SEO/OpenGraph metadata**, and **foundational accessibility regressions** across desktop (`1440x900`) and mobile (`390x844`) viewports.

---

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

## LUNAYR Reference Stack

| Repository | Purpose | Stack |
|---|---|---|
| [`playwright-release-gate`](https://github.com/lunayr-studio/playwright-release-gate) | Pre-deploy visual, SEO &amp; a11y CI gate | TypeScript, Playwright, GitHub Actions |
| [`spring-nextjs-lockstep`](https://github.com/lunayr-studio/spring-nextjs-lockstep) | Contract-first SaaS with CI drift gate | Java 21, Spring Boot 3, Next.js 15 |
| [`angular-spring-enterprise-starter`](https://github.com/lunayr-studio/angular-spring-enterprise-starter) | Enterprise B2B portals &amp; ERPs | Java 21, Spring Boot 3, Angular 19 |
| [`async-llm-worker-kit`](https://github.com/lunayr-studio/async-llm-worker-kit) | Async AI workers with Pydantic fallbacks | Python, FastAPI, Redis |

## License

MIT - [LUNAYR Studio](https://lunayr.fr)
