# Changelog

## v1.0.0 - 2026-12-29

- Initial release of `playwright-release-gate` CLI and composite GitHub Action (`@v1`).
- Multi-viewport layout checks (`desktop` `1440x900`, `mobile` `390x844`) for horizontal overflow and header/nav overlaps.
- SEO & OpenGraph metadata checks, foundational accessibility checks, and `HEAD`-first same-origin internal link checks.
- Native `$GITHUB_STEP_SUMMARY` Markdown reporting, `--json`, `--skip-links`, and `--skip-checks` options.
