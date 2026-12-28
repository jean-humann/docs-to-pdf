# docs-to-pdf v2 — Pure Blood Edition

A **100% pure-Blood** documentation-to-PDF 1.7 CLI generator powered by **[bloodpdf](https://github.com/ilyasakin/bloodpdf)** (`caps: []`, zero `unsafe`, deterministic PDF 1.7).

Replaces the entire Node.js + TypeScript + Puppeteer + Headless Chromium + `pdf-lib` + Express stack (~1.74 GB runtime) with a **single 3.7 MB native binary** that crawls any documentation site (Docusaurus, VitePress, MkDocs Material, Starlight, Sphinx, plain HTML — or reads local static builds directly from disk) and renders publication-grade PDFs in **milliseconds**.

See **[AVANT_APRES.md](AVANT_APRES.md)** for the full measured Before vs After benchmark and side-by-side visual comparison against `v1.4.0` (`master`).

## Highlights

- **Single 3.7 MB static binary** — zero Node.js, zero Chromium, zero `node_modules`.
- **Up to 310× faster locally, 21× faster on live HTTPS** — **63 ms** end-to-end on a 5-page local `--docsDir` build (**106 ms** with `--includeSiteCss`) vs **19.6 s** with Puppeteer + Chrome; **1.01 s** on live `docusaurus.io` with `--includeSiteCss` (parallel Wave 1 seed prefetch + unified Wave 2 asset batch) vs **20.9 s**.
- **Up to 46× less memory & 194× less CPU** — ~55–73 MB peak RSS vs 1.7–2.5 GB for Headless Chrome.
- **Full v1 CLI & layout parity**:
  - **All standard paper formats** — `A0`, `A1`, `A2`, `A3`, `A4`, `A5`, `A6`, `Letter`, `Legal`, `Tabloid`, `Ledger`.
  - **Full CSS `--pdfMargin` shorthand** — 1, 2, 3, or 4 values (`mm`, `cm`, `in`, `pt`, `px`).
  - **Real `--extractIframes`** — inlines `srcdoc` and same-origin `<iframe src>` content safely in both HTTP and `--docsDir` modes (cross-origin iframes stay blocked).
- **Publication-grade visual fidelity across frameworks**:
  - **Generic `--includeSiteCss` engine** — comment-safe & string-safe filter for web-only scrollbar pseudo-elements, auto-extraction of the site's light-mode primary color (`--ifm-*`, `--vp-*`, `--md-*`, `--sl-*`, `--color-primary`, etc.), and generic print-hardening for tables, code blocks, line numbers, dark-mode duplicates, and permalink anchors.
  - **Pure-Blood SVG `<style>` inliner (`src/svg_prep.blood`)** — resolves internal SVG `<style>` class/id/tag rules, normalizes leading-dot decimals, and synthesizes missing `viewBox` attributes for crisp vector banners and diagrams.
  - **Inline vector emojis (`src/emoji.blood`)** — renders common documentation emojis as crisp inline vector `<svg>` icons with zero tofu boxes (`□`) while keeping PDF `/Outlines` clean plain text.
  - **Native CSS3 Paged Media via `bloodpdf`** — automatic PDF `/Outlines` bookmarks (`<h1>`–`<h6>`), opt-in `@page` & `@page :first` running headers/footers, clickable cross-page `#anchor` links (`#336`), TrueType UTF-8 font subsetting, and vector SVG cover logos.
- **Zero-server `--docsDir`** — reads local static builds directly from disk via `std.sys.Fs` (no Express server, no port probing), resolving relative `--coverImage`, `--baseUrl` prefix, local CSS, and local iframes cleanly with 0 warnings.
- **Capability-enforced security** — `bloodpdf` declares `caps: []` (mathematically SSRF-impossible rendering core), and Blood's `http.Client.Reactor` stays fail-closed (`allow_http: false, allow_private_ips: false`) for public HTTPS sites.

## Requirements

- [Blood toolchain](https://github.com/anomalyco/blood) `v0.0.25` (macOS arm64, Linux x86-64, or Linux arm64)

## Build & Test

```sh
blood test                         # 18 offline unit + end-to-end tests (http.Client.Stub + MemFs)
blood check && blood lint          # Type, ownership, capability & 0-lint verification
blood build --release -o docs-to-pdf
```

### Docker (multi-stage Pure-Blood image)

```sh
docker build -t docs-to-pdf:blood .
docker run --rm -v "$PWD:/work" -w /work docs-to-pdf:blood docusaurus --version=3 \
  --initialDocURLs="https://docusaurus.io/docs" \
  --includeSiteCss \
  -o /work/docusaurus.pdf
```

## Usage

### Docusaurus v1 / v2 / v3 (live HTTPS, with full site theme)

```sh
./docs-to-pdf docusaurus --version=3 \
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
./docs-to-pdf docusaurus --version=3 \
  --docsDir=./build \
  --includeSiteCss \
  --coverTitle="My Docs" \
  --coverImage="/img/logo.svg" \
  --excludeCoverPageHeaderFooter \
  -o docs.pdf
```

### Generic documentation site (`core` — VitePress, MkDocs, Starlight, Sphinx, etc.)

```sh
./docs-to-pdf \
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

## Architecture

```
src/
├── main.blood         CLI entrypoint, capability boundary, timing & JSON telemetry
├── cli.blood          Argument parser (v1-compatible flags + Blood-native options)
├── config.blood       Strongly-typed Config, PaperFormat (A0–A6, Letter, Legal, Tabloid, Ledger), 1–4 value Margins, Docusaurus presets
├── url.blood          WHATWG URL resolution, same-origin checks, canonical page keys (#336), fail-closed policy
├── svg_prep.blood     Pure-Blood SVG <style> CSS inliner, opacity normalizer & viewBox synthesizer
├── emoji.blood        Pure-Blood inline vector <svg> emoji renderer & UTF-8 text escaper
├── dom.blood          HTML5 DOM extraction, O(1) CSS3 selector matcher, iframe inliner, generic line numbering & dark-mode filter
├── fetch.blood        HTTP/HTTPS client (pkg/http + concurrent execute_all) & direct --docsDir FS
├── crawler.blood      Single-parse cached DOM crawler, parallel Wave 1 seeds + unified Wave 2 asset/CSS/iframe/cover batch
├── document.blood     Pure Cover + TOC + fast-path internal link rewriter + comment-safe site-CSS sanitizer & CSS3 @page print
├── fonts.blood        Custom --font loader + system TrueType UTF-8 discovery
├── render.blood       Pure bridge to bloodpdf.render_html_to_pdf (caps: [])
└── docs_to_pdf_tests.blood  18 offline unit & end-to-end PDF 1.7 verification tests
```

## License

MIT — see [LICENSE](LICENSE).
