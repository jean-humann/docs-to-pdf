# docs-to-pdf v2 — Pure Blood Edition

A **100% pure-Blood** documentation-to-PDF 1.7 CLI generator powered by **[bloodpdf](https://github.com/ilyasakin/bloodpdf)** (`caps: []`, zero `unsafe`, deterministic PDF 1.7).

Replaces the entire Node.js + TypeScript + Puppeteer + Headless Chromium + `pdf-lib` + Express stack (~1.74 GB runtime, 739 npm packages) with a **single 3.6 MB native binary** that crawls documentation sites (or reads local static builds directly from disk) and renders publication-grade PDFs in **milliseconds**.

See **[AVANT_APRES.md](AVANT_APRES.md)** for the full measured Before vs After benchmark and side-by-side visual comparison against `v1.4.0` (`master`).

## Highlights

- **Single 3.6 MB static binary** — zero Node.js, zero Chromium, zero `node_modules`.
- **Up to 580× faster locally, 13× faster on live HTTPS** — 39 ms end-to-end on a 5-page Docusaurus v3 build (vs 22.7 s with Puppeteer + Chrome), 1.78 s on live `docusaurus.io` (vs 23.0 s).
- **39× less memory** — ~52 MB peak RSS vs ~2.0 GB for Headless Chrome.
- **Native CSS3 Paged Media via `bloodpdf`**:
  - Automatic PDF `/Outlines` bookmarks from `<h1>`–`<h6>` (replaces 450 LoC of DOM-walking + `pdf-lib` binary patching).
  - Native `@page` & `@page :first` running headers/footers (replaces Puppeteer's double-render + `pdf-lib` cover-page splicing).
  - Clickable internal cross-page `#anchor` jump links (`#336`) and external `/URI` links.
  - TrueType UTF-8 font subsetting (auto-discovers system TTFs or accepts custom `--font`).
  - Crisp native inline `<svg>` support on cover pages and inside docs (upgrading over v1's PNG/JPEG-only cover).
- **Zero-server `--docsDir`** — reads local Docusaurus builds directly from disk via `std.sys.Fs` (replaces v1's Express HTTP server + port probing).
- **Capability-enforced security** — `bloodpdf` declares `caps: []` (mathematically SSRF-impossible rendering core), and Blood's `http.Client.Reactor` stays fail-closed (`allow_http: false, allow_private_ips: false`) for public HTTPS sites.

## Requirements

- [Blood toolchain](https://github.com/anomalyco/blood) `v0.0.25` (macOS arm64, Linux x86-64, or Linux arm64)

## Build & Test

```sh
blood test                         # 10 offline unit + end-to-end tests (http.Client.Stub + MemFs)
blood check && blood lint          # Type, ownership, capability & lint verification
blood build --release -o docs-to-pdf
```

## Usage

### Docusaurus v1 / v2 / v3 (live HTTPS)

```sh
./docs-to-pdf docusaurus --version=3 \
  --initialDocURLs="https://docusaurus.io/docs" \
  --coverTitle="Docusaurus Documentation" \
  --coverSub="Generated with docs-to-pdf (Blood + bloodpdf)" \
  --coverImage="https://docusaurus.io/img/docusaurus.svg" \
  --excludeCoverPageHeaderFooter \
  -o docusaurus.pdf
```

### Local static Docusaurus build (direct filesystem read, zero HTTP server)

```sh
./docs-to-pdf docusaurus --version=3 \
  --docsDir=./build \
  --coverTitle="My Docs" \
  --excludeCoverPageHeaderFooter \
  -o docs.pdf
```

### Generic documentation site (`core`)

```sh
./docs-to-pdf \
  --initialDocURLs="https://example.com/docs/intro" \
  --contentSelector="article" \
  --paginationSelector="a.next-page" \
  --excludeSelectors=".breadcrumbs,.edit-link" \
  --paperFormat=A4 \
  --pdfMargin="18mm,15mm,18mm,15mm" \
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
├── config.blood       Strongly-typed Config, PaperFormat, Margins, Docusaurus v1/v2/v3 presets
├── url.blood          WHATWG URL resolution, canonical page keys (#336), fail-closed policy
├── dom.blood          HTML5 DOM extraction, O(1) CSS3 selector matcher, UTF-8 text sanitizer
├── fetch.blood        HTTP/HTTPS client (pkg/http + concurrent execute_all) & direct --docsDir FS
├── crawler.blood      Pagination crawler, cycle detection, concurrent image/SVG hydration
├── document.blood     Pure Cover + TOC + internal link rewriter + CSS3 @page print stylesheet
├── fonts.blood        Custom --font loader + system TrueType UTF-8 discovery
├── render.blood       Pure bridge to bloodpdf.render_html_to_pdf (caps: [])
└── docs_to_pdf_tests.blood  Offline unit & end-to-end PDF 1.7 verification suite
```

## License

MIT — see [LICENSE](LICENSE).
