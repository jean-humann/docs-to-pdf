# docs-to-pdf v2 — Pure Blood Edition

A **100% pure-Blood** documentation-to-PDF 1.7 CLI generator powered by **[bloodpdf](https://github.com/ilyasakin/bloodpdf)** (`caps: []`, zero `unsafe`, deterministic PDF 1.7) — shipped both as **standalone native binaries** and as a **zero-dependency npm package** (`docs-to-pdf`) for seamless continuity with v1.

Replaces the entire Node.js + TypeScript + Puppeteer + Headless Chromium + `pdf-lib` + Express stack (~1.74 GB runtime) with a **single ~5.9 MB native binary** (including pure-Blood `bloodpdf v1.2.3`, `image`, and `mermaid`, all at `caps: []`) that crawls any documentation site (Docusaurus, VitePress, MkDocs Material / FastAPI, Astro Starlight, Sphinx, mdBook, Nextra v4, Fumadocs, plain HTML — or reads local static builds directly from disk) and renders publication-grade PDFs in **milliseconds**.

See **[AVANT_APRES.md](https://github.com/jean-humann/docs-to-pdf/blob/master/AVANT_APRES.md)** for the full measured Before vs After benchmark and side-by-side visual comparison against `v1.4.0` (`master`).

## Highlights

- **Single ~5.9 MB standalone native binary + 9 KB zero-dependency npm wrapper** — zero Chromium, zero Puppeteer, zero `node_modules` bloat.
- **High-throughput pure-Blood networking & parallel sidebar prefetch** — 5-minute DNS `HostCache`, exponential-backoff HTTP retry (`http.Client.Retry`), tuned HTTP/1.1+2 keep-alive connection pool (`16` idle/host), parallel Wave 1 seed & speculative sidebar prefetch (crawling 10 live HTTPS pages in ~1.5 s instead of `10 × RTT`), and unified Wave 2 asset hydration (including `<source srcset>`, `data-src`, CSS `url()` assets, and same-origin iframes).
- **End-to-end streaming, CSS dead-rule tree-shaking & ultra-low memory (~14–17 MiB RSS)** — flat arena HTML5 DOM (`bloodpdf v1.2.3`), `CssUsageFilter` dead-rule tree-shaking cutting shipped site CSS by **40%–74%** and speeding up rendering up to **3.9×**, single-pass CSS sanitization + accent detection, incremental per-page DOM release, and 64 KiB UTF-8-aligned streaming straight into `bloodpdf.StreamingRenderer`.
- **Native WebP/GIF/BMP/QOI/PPM & Mermaid diagrams (zero FFI, `caps: []`)**:
  - Pure-Blood `pkg/image` natively transcodes WebP, GIF, BMP, QOI, and PPM images (external and inline `data:` URIs) into lossless PNG with a 16M-pixel decompression-bomb cap.
  - Pure-Blood `pkg/mermaid` natively renders unrendered Mermaid blocks (`<pre><code class="language-mermaid">`, `<pre class="mermaid">`, `<div class="mermaid">`) into crisp vector SVG 1.1 flowcharts, sequence, state, pie, and class diagrams.
- **Full v1 CLI, npm & programmatic API continuity**:
  - Drop-in `npx docs-to-pdf ...` and `npm install -g docs-to-pdf` (downloads & SHA-256-verifies the matching native binary from GitHub Releases automatically; supports `DOCS_TO_PDF_BINARY` override and `DOCS_TO_PDF_DOWNLOAD_BASE_URL` for private mirrors).
  - Programmatic Node.js / TypeScript API (`generatePDF`, `generateDocusaurusPDF`) preserved with zero runtime dependencies.
  - **All standard paper formats** — `A0`, `A1`, `A2`, `A3`, `A4`, `A5`, `A6`, `Letter`, `Legal`, `Tabloid`, `Ledger`.
  - **Full CSS `--pdfMargin` shorthand** — 1, 2, 3, or 4 values (`mm`, `cm`, `in`, `pt`, `px`).
  - **Real `--extractIframes`** — inlines `srcdoc` and same-origin `<iframe src>` content safely in both HTTP and `--docsDir` modes (cross-origin iframes stay blocked).
- **100% generic, standards-driven visual fidelity across frameworks (zero framework hardcoding)**:
  - **Universal CSS4/5 + CSS Nesting engine (`src/css_color.blood`, `src/css_calc.blood`, `src/css_sanitize.blood`)** — lowers `oklch()`, `oklab()`, `hsl()`/`hsla()`, `rgb(... / a)`, `color-mix()`, `calc()` with `var(--*)`, `repeat(auto-fill|auto-fit, minmax(...))`, CSS Nesting (`&` desugaring), `@layer` / `@property`, `@container` / `@supports`, and Tailwind v4 escaped selectors (`\32 xl`, arbitrary values), with dead-rule tree-shaking against the live document DOM.
  - **Universal `::before` / `::after` icon & content engine (`src/css_icons.blood`)** — resolves `:root` light-mode CSS custom properties (including minified Tailwind v4 `var()` boundaries), evaluates CSS3 specificity + cascade, and materializes `mask-image`, `background` vector SVG icons, and `content: "..."` pseudo-elements (admonitions, package-manager tabs, external-link arrows, terminal dots) with zero framework-specific rules.
  - **Pure-Blood SVG `<style>` inliner (`src/svg_prep.blood`, `src/svg_style.blood`)** — resolves internal SVG `<style>` class/id/tag rules (including CDO/CDC/CDATA wrappers), normalizes leading-dot decimals and single-quoted attributes, preserves responsive vector banners, and synthesizes intrinsic `viewBox` attributes for crisp vector diagrams.
  - **Inline vector emojis & monospace glyph fallbacks (`src/emoji.blood`)** — renders documentation emojis as crisp inline vector `<svg>` icons and maps rounded box-drawing / diamond symbols (`╭╮╯╰◇◆`) to universally available monospace glyphs with zero tofu boxes (`□`) while keeping PDF `/Outlines` clean plain text.
  - **Native CSS3 Paged Media via `bloodpdf`** — automatic PDF `/Outlines` bookmarks (`<h1>`–`<h6>`), opt-in `@page` & `@page :first` running headers/footers, clickable cross-page `#anchor` links (`#336`), TrueType UTF-8 font subsetting, and vector SVG cover logos.
- **Zero-server `--docsDir`** — reads local static builds directly from disk via `std.sys.Fs` (no Express server, no port probing), resolving relative `--coverImage`, `--baseUrl` prefix, local CSS, and local iframes cleanly with 0 warnings.
- **Capability-enforced security** — `bloodpdf`, `image`, and `mermaid` all declare `caps: []` (mathematically SSRF-impossible rendering & media core), and Blood's `http.Client.Reactor` stays fail-closed (`allow_http: false, allow_private_ips: false`) for public HTTPS sites.

## Installation

### 1. npm / npx (seamless v1 continuity — 0 dependencies)

```sh
# Run directly with npx
npx docs-to-pdf docusaurus --version=3 \
  --initialDocURLs="https://docusaurus.io/docs" \
  --includeSiteCss

# Or install globally
npm install -g docs-to-pdf
```

The npm package (`8.8 KB`, zero dependencies) automatically downloads and verifies (`SHA256SUMS.txt`) the matching prebuilt native binary (`linux-x86_64`, `linux-arm64`, `macos-arm64`) from GitHub Releases.

Environment variables for custom setups:
- `DOCS_TO_PDF_BINARY=/path/to/docs-to-pdf` — use a custom/preinstalled binary directly
- `DOCS_TO_PDF_DOWNLOAD_BASE_URL=https://mirror.internal/docs-to-pdf/v2.0.0` — use a private artifact mirror (HTTPS required; set `DOCS_TO_PDF_ALLOW_INSECURE_HTTP=1` for non-loopback HTTP)
- `DOCS_TO_PDF_CACHE_DIR=/path/to/cache` — override the binary cache directory
- `DOCS_TO_PDF_SKIP_DOWNLOAD=1` — skip the `postinstall` binary download
- `DOCS_TO_PDF_HTTP_AUTH_USER` / `DOCS_TO_PDF_HTTP_AUTH_PASSWORD` — supply HTTP Basic Auth credentials via environment variables instead of CLI arguments

### 2. Standalone native binary (zero Node.js)

Download `docs-to-pdf-{linux-x86_64,linux-arm64,macos-arm64}` and `SHA256SUMS.txt` from [GitHub Releases](https://github.com/jean-humann/docs-to-pdf/releases).

### 3. Docker (~11.5 MB `FROM scratch` image, zero shell, zero Chromium)

```sh
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD:/work" -w /work ghcr.io/jean-humann/docs-to-pdf:latest \
  docusaurus --version=3 \
  --initialDocURLs="https://docusaurus.io/docs" \
  --includeSiteCss \
  -o /work/docusaurus.pdf

# Offline local static build (zero HTTP server)
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD/build:/site:ro" -v "$PWD:/work" ghcr.io/jean-humann/docs-to-pdf:latest \
  docusaurus --version=3 \
  --docsDir=/site \
  --includeSiteCss \
  -o /work/docs.pdf
```

### 4. Build from source

Requires [Blood toolchain](https://github.com/anomalyco/blood) `v0.0.25` (and Node.js `>= 20.17.0` only if running the npm wrapper tests):

```sh
blood pkg fetch
blood check && blood test && blood lint   # 46 offline Blood tests, 0 lint findings
blood build --release -o docs-to-pdf
npm test                                  # 6 npm wrapper & programmatic API tests
```

## Usage

### Docusaurus v1 / v2 / v3 (live HTTPS, with full site theme)

```sh
docs-to-pdf docusaurus --version=3 \
  --initialDocURLs="https://docusaurus.io/docs" \
  --includeSiteCss \
  --coverTitle="Docusaurus Documentation" \
  --coverSub="Generated with docs-to-pdf (Blood + bloodpdf)" \
  --coverImage="https://docusaurus.io/img/docusaurus.svg" \
  --excludeCoverPageHeaderFooter \
  -o docusaurus.pdf
```

### Local static build (direct filesystem read, zero HTTP server)

```sh
docs-to-pdf docusaurus --version=3 \
  --docsDir=./build \
  --includeSiteCss \
  --coverTitle="My Docs" \
  --coverImage="/img/logo.svg" \
  --excludeCoverPageHeaderFooter \
  -o docs.pdf
```

### Generic documentation site (`core` — VitePress, MkDocs, Starlight, Sphinx, etc.)

```sh
docs-to-pdf \
  --initialDocURLs="https://example.com/docs/intro" \
  --contentSelector="article" \
  --paginationSelector="a.next-page" \
  --excludeSelectors=".breadcrumbs,.edit-link" \
  --includeSiteCss \
  --extractIframes \
  --paperFormat=A4 \
  --pdfMargin="18mm,15mm,18mm" \
  --headerTemplate="{title}" \
  --footerTemplate="Page {page} / {pages}" \
  --json \
  -o docs.pdf
```

### Programmatic Node.js / TypeScript API

```js
const { generateDocusaurusPDF, generatePDF } = require('docs-to-pdf');

await generateDocusaurusPDF({
  version: 3,
  docsDir: './build',
  includeSiteCss: true,
  coverTitle: 'My Documentation',
  outputPDFFilename: 'docs.pdf',
});
```

## Architecture

```
bin/docs-to-pdf.js         Strict CommonJS CLI launcher (zero deps, forwards to native binary)
lib/binary.js              Platform resolver, SHA-256 verified release downloader & local cache
lib/index.js (+ .d.ts)     Programmatic Node.js / TypeScript API (generatePDF, generateDocusaurusPDF)
scripts/postinstall.js     Automatic prebuilt binary fetch on npm install
src/
├── main.blood               CLI entrypoint, capability boundary, timing & JSON telemetry
├── cli.blood                Argument parser (v1-compatible flags + Blood-native options)
├── config.blood             Strongly-typed Config, PaperFormat (A0–A6, Letter, Legal, Tabloid, Ledger), 1–4 value Margins, Docusaurus presets
├── url.blood                WHATWG URL resolution, same-origin checks, canonical page keys (#336), fail-closed policy
├── emoji.blood              Text sanitizer, HTML/attr escapers & inline vector <svg> emoji renderer
├── selectors.blood          Pre-compiled CSS3 selector engine (O(1) pure-class Set + tag/class gating)
├── termy.blood              Safe Termynal (`<div class="termy">`) allowlist renderer with badge propagation
├── dom.blood                HTML5 DOM extraction, asset/iframe discovery, line numbering & serialization
├── svg_style.blood          SVG `<style>` CSS rule compiler & O(1) class-indexed matcher
├── svg_prep.blood           SVG extractor, sanitizer, style inliner, sprite-strip collapser & viewBox synthesizer
├── fetch.blood              HTTP/HTTPS client (pkg/http + concurrent execute_all) & direct --docsDir FS
├── crawler.blood            Single-parse cached DOM crawler, Wave 1 seed prefetch + Wave 2 asset/CSS/iframe batch
├── css_color.blood          CSS Color 4 & 5 lowering (`oklch`, `oklab`, `hsl`, `rgb / a`, `color-mix`, SVG mask tinting)
├── css_calc.blood           Constant `calc()` + `var(--*)` evaluator & CSS Grid `repeat(auto-fit/fill)` lowering
├── css_icons.blood          Universal `:root` variable cascade & `::before`/`::after` vector icon/content engine
├── css_sanitize.blood       Comment/string-safe site CSS sanitizer, CSS Nesting desugaring, dead-rule tree-shaker & `@page` builder
├── print_styles.blood       Shared default print & `--includeSiteCss` print-hardening stylesheets
├── document.blood           Cover + TOC + internal PDF link rewriter + demand-driven font analysis
├── fonts.blood              Custom `--font` loader + demand-driven system TrueType UTF-8 discovery
├── render.blood             Zero-copy owned & `O(1)` streaming bridge to `bloodpdf` (`caps: []` core)
└── docs_to_pdf_tests.blood  46 offline unit, security, fidelity & end-to-end PDF 1.7 tests
tests/npm/wrapper.test.js  6 npm CLI, CommonJS, SHA-256 & API E2E tests
```

## License

MIT — see [LICENSE](LICENSE).
