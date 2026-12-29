# playwright-release-gate

Pre-deploy Playwright CI gate for catching **layout overlaps**, **horizontal overflow**, **broken internal links**, **missing SEO/OpenGraph metadata**, and **foundational accessibility regressions** across desktop (`1440x900`) and mobile (`390x844`) viewports.

---

## Why Use This

Most web regressions slip through unit tests because they only manifest in a real browser viewport: a sticky navbar overlapping a link on mobile, an unclosed container causing horizontal scroll, a missing `<meta name="description">`, or a broken internal route. `playwright-release-gate` runs headless Chromium in seconds and fails CI (`exit 1`) before bad builds reach production.

## Checks Performed

| Category | Severity | What It Verifies |
|---|---|---|
| **Layout** (`desktop` + `mobile`) | `error` | Horizontal overflow (`scrollWidth > innerWidth + 2px`) and overlapping visible `header` / `nav` interactive elements (ignoring parent/child containment) |
| **SEO** | `error` / `warning` | `<html lang>`, `<title>`, `<meta name="description">` (`error`); `<link rel="canonical">`, `og:title`, `og:description` (`warning`) |
| **Accessibility** | `error` / `warning` | Missing `img[alt]`, missing `<h1>`, unlabeled visible links/buttons (`error`); multiple `<h1>` tags (`warning`) |
| **Internal Links** | `error` | Crawls up to 50 unique same-origin `<a href>` targets using `HEAD` (with `GET` fallback on `405`/`501`) and fails on HTTP `>= 400` |

## Quickstart (CLI)

```bash
npm install
npx playwright install chromium
npm run build
node dist/src/cli.js --url https://example.com
```

### CLI Options

- `--url <url>` (required): Target page URL to audit
- `--json`: Output machine-readable JSON report instead of text summary
- `--skip-links`: Skip same-origin internal link HTTP checks
- `--help`, `-h`: Print usage information

Exit code is `0` when zero `error` findings are reported, and `1` otherwise.

## GitHub Action Usage

```yaml
name: Release Gate

on:
  pull_request:

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - name: Run Playwright Release Gate
        uses: lunayr-studio/playwright-release-gate@main
        with:
          url: https://your-staging-url.example.com
```

Optional input: `skip_links: "true"` to skip internal link crawling.

## Project Structure

```text
src/
  cli.ts           # CLI entrypoint and argument validation
  runner.ts        # Multi-viewport Playwright orchestrator
  types.ts         # Shared report and issue types
  checks/
    a11y.ts        # Foundational accessibility checks
    layout.ts      # Overflow and header/nav overlap detection
    links.ts       # Same-origin link status verification
    seo.ts         # HTML & OpenGraph metadata checks
tests/
  gate.test.ts     # End-to-end fixture server tests
action.yml         # Composite GitHub Action definition
```

## Development

```bash
npm run typecheck
npm test
```

## License

MIT - [LUNAYR Studio](https://lunayr.fr)
