# Contributing to docs-to-pdf

Thank you for your interest in contributing to **docs-to-pdf**!

## Architecture

`docs-to-pdf` v2 is written in **Pure Blood** (`src/*.blood`, powered by `bloodpdf`) and distributed as:
1. Native standalone binaries (`linux-x86_64`, `linux-arm64`, `macos-arm64`) on GitHub Releases
2. A zero-dependency **npm wrapper** (`bin/docs-to-pdf.js`, `lib/`) for seamless `npx docs-to-pdf` / `npm i -g docs-to-pdf` / Node.js API usage
3. A multi-stage **Docker image** (`ghcr.io/jean-humann/docs-to-pdf`)

## Prerequisites

- [Blood toolchain](https://github.com/anomalyco/blood) `v0.0.25` (required for building & testing the native core)
- Node.js `>= 20.17.0` (only needed to run the zero-dependency npm wrapper tests)

## Development Workflow

```sh
# 1. Fetch locked dependencies & verify types, ownership, capabilities, offline tests, and lint (0 findings)
blood pkg fetch
blood check && blood test && blood lint

# 2. Build the native release binary
blood build --release -o docs-to-pdf

# 3. Run the npm wrapper & programmatic API tests against the built binary
npm test
```

## Pull Request Guidelines

- Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `perf:`, `docs:`, `ci:`, `chore:`).
- Keep rendering and print-hardening logic **generic** across documentation frameworks (no site-specific hardcoding).
- Ensure `blood check`, `blood test`, `blood lint` (0 findings), and `npm test` all pass before opening a PR.
