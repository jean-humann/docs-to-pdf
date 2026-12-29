# Avant / Après — `docs-to-pdf` v1.4.0 (Node + Puppeteer) vs v2.0.0 (Pure Blood + `bloodpdf`)

Benchmark reproductible exécuté sur **Apple Silicon (macOS arm64)** sur les **5 mêmes pages réelles de Docusaurus v3** (`https://docusaurus.io/docs`, `/docs/category/getting-started`, `/docs/installation`, `/docs/configuration`, `/docs/playground`) avec couverture SVG, table des matières (43 entrées), réécriture des liens internes PDF (`#336`), sommaire `/Outlines`, prétraitement SVG `<style>`, emojis vectoriels inline, crawl parallèle Wave 1 / Wave 2 et rendu fidèle au thème du site (`--includeSiteCss`). Toutes les exécutions Après produisent **0 avertissement** (`warnings: []`).

## 1. Métriques mesurées (Avant vs Après — v2.0.0 final optimisé)

| Métrique (médiane sur 3 runs) | **Avant** (`master` v1.4.0 — Node.js + Puppeteer + Chrome + `pdf-lib`) | **Après** (`feat/blood` v2.0.0 — mode défaut) | **Après** (`feat/blood` v2.0.0 — `--includeSiteCss`) | Gain (défaut / Site CSS) |
| --- | ---: | ---: | ---: | ---: |
| **Build local `--docsDir` (5 pages + logo SVG)** | ~19,58 s (serveur Express + Chrome) | **63,1 ms** (`40 ms` interne : `9 ms` FS + `2 ms` assemble + `28 ms` rendu) | **106,1 ms** (`88 ms` interne : `9 ms` FS + `2 ms` assemble + `75 ms` rendu) | **310× / 185× plus rapide** |
| **HTTP local (5 pages identiques)** | **19,58 s** (19 576 ms) | **72,9 ms** (`57 ms` interne : `19 ms` HTTP + `2 ms` assemble + `35 ms` rendu) | **126,2 ms** (`107 ms` interne : `16 ms` HTTP + `4 ms` assemble + `86 ms` rendu) | **269× / 155× plus rapide** |
| **HTTPS live (`docusaurus.io`, 5 pages)** | **20,92 s** (20 922 ms) | **1,10 s** (`1 048 ms` HTTPS // + `2 ms` assemble + `32 ms` rendu, min `0,91 s`) | **1,01 s** (`936 ms` HTTPS // + `2 ms` assemble + `56 ms` rendu, min `0,80 s`) | **19,1× / 20,7× plus rapide** |
| **Démarrage à froid (`--vers`, médiane 5 runs)** | **192,3 ms** | **5,01 ms** | **5,01 ms** | **38,4× plus rapide** |
| **Temps CPU (user + sys, 5 pages)** | **5,81 s** (local) / **5,26 s** (live) | **0,03 s** (`--docsDir`) / **0,14 s** (live) | **0,07 s** (`--docsDir`) / **0,16 s** (live) | **194× / 83× moins de CPU (local)** |
| **Mémoire pic (Max RSS)** | **2 537 Mo** (local) / **1 726 Mo** (live) | **55,3 Mo** (`--docsDir`) / **68,9 Mo** (live) | **60,7 Mo** (`--docsDir`) / **72,8 Mo** (live) | **46× / 42× moins de RAM (local)** |
| **Empreinte disque / déploiement** | **241,3 Mo `node_modules` + ~1,5 Go Chrome** (~1,74 Go) | **5,9 Mo** binaire natif unique (incl. `bloodpdf`, `image`, `mermaid`) | **5,9 Mo** binaire natif unique | **~300× plus léger** |
| **Taille du PDF généré (live 5 pages)** | **2,01 Mo** (27 pages) | **234 Ko** (24 pages) | **304 Ko** (28 pages) | **8,8× / 6,8× plus léger** |

## 2. Qualité graphique, parité fonctionnelle & Architecture (100% générique, 0 hardcoding)

| Aspect | **Avant** (TypeScript / Node / Puppeteer) | **Après** (100% Pure Blood + `bloodpdf`) |
| --- | --- | --- |
| **Moteur de rendu PDF** | Headless Chromium (C++/Blink/Skia) piloté via CDP | `bloodpdf 1.2.3` (`caps: []`, 0 `unsafe`, PDF 1.7 déterministe) + `image` & `mermaid` (`caps: []`) |
| **Crawl & hydratation réseau** | Navigation séquentielle Chromium page par page | **Wave 1 parallèle** (`initialDocURLs` + prefetch spéculatif sidebar ×16) + **Wave 2 unifiée** (images, `<source srcset>`, `data-src`, CSS site, CSS `url()`, iframes même origine, couverture) + cache DOM parse unique par page |
| **Moteur CSS4/5, Nesting & Tree-shaking** | CSS chargé intégralement par Chrome | **`css_color.blood`, `css_calc.blood`, `css_sanitize.blood`** : abaissement `oklch`/`oklab`/`hsl`/`color-mix`/`calc()`, dépliage CSS Nesting (`&`), `@layer`/`@property`/`@container`, classes Tailwind v4 échappées, + **tree-shaking des règles CSS mortes (`-40%` à `-74%` de CSS, rendu jusqu'à `3,9×` plus rapide)** |
| **Icônes `::before` / `::after` universelles** | Rendu natif Blink | **`css_icons.blood`** : résolution cascade `:root` clair + spécificité CSS3 + matérialisation SVG (`mask-image`, `background`, `content: "..."`) sur 8 frameworks (zéro hardcoding) |
| **SVG internes & externes (`<style>`)** | Rendu via Blink | **`svg_prep.blood` + `svg_style.blood`** : inline automatiquement les règles `<style>` (`.class`, `#id`, balises, blocs CDATA/CDO), normalise `opacity=".xxx"` & attributs simples, et synthétise `viewBox` (compatible tous sites) |
| **Emojis couleur & glyphes monospace** | Bitmaps système Chrome | **`emoji.blood`** : icônes `<svg>` 100% vectorielles inline + normalisation box-drawing/losanges (0 tofu `□`, `/Outlines` texte propre) |
| **Parité CLI & formats** | `--paperFormat` (`A0–A6`, `Letter`, `Legal`, `Tabloid`, `Ledger`), `--pdfMargin` (1–4 valeurs CSS), `--extractIframes` | **Parité complète** : tous formats `A0–A6`/`Letter`/`Legal`/`Tabloid`/`Ledger`, marges CSS 1/2/3/4 valeurs, `--extractIframes` réel (`srcdoc` + `<iframe src>` même origine en HTTP et `--docsDir`) |
| **Signets PDF (`/Outlines`)** | ~450 lignes de script injecté dans Chrome + patching binaire `pdf-lib` | **Natif et automatique** dans `bloodpdf` sur `<h1>`–`<h6>` |
| **Couverture sans header/footer** | Double rendu Puppeteer + `swapLeadingCoverPages` via `pdf-lib` | **CSS3 natif** `@page :first { @top-center { content: none; } }` |
| **Mode `--docsDir` local** | Serveur HTTP Express éphémère (`port 3000..3010`) + crawl localhost | Lecture directe `std.sys.Fs` (0 serveur, 0 port, `9 ms`), résolution locale relative de `--coverImage` & `--baseUrl`, **0 avertissement** |
| **CI/CD, Docker & Qualité** | Workflows Node/Yarn + image Docker Chromium (>1 Go) + Jest | Workflows **Pure-Blood** (`ci.yml`, `docker-ci.yml`, `publish.yml`) + `Dockerfile` multi-stage `ubuntu:24.04` (polices Liberation Sans/Mono régulier+gras+italique), **`blood test` 44/44 offline pass, `blood lint` 0 alerte, `npm test` 6/6 pass** |

### Optimisations CSS & latence de rendu multi-frameworks (`CssUsageFilter` + zero-alloc fast paths)

Mesures pommes-à-pommes (`--includeSiteCss`, 1 page live en cache identique) entre le pipeline Pure Blood initial (`38190f0`) et le pipeline final optimisé :

| Framework | CSS envoyé à `bloodpdf` (Avant → Après) | Réduction CSS | Latence rendu `bloodpdf` (Avant → Après) |
| --- | ---: | ---: | ---: |
| **Fumadocs** (Tailwind v4, inédit) | `228 258 B` → **`58 794 B`** | **-74,2%** | `43 ms` → `54 ms` *(+ nesting & icônes)* |
| **Docusaurus v3** | `184 165 B` → **`54 286 B`** | **-70,5%** | `41 ms` → **`11 ms` (3,7×)** |
| **VitePress** | `168 843 B` → **`52 924 B`** | **-68,7%** | `35 ms` → `37 ms` *(+ 27 icônes `↗`)* |
| **FastAPI / MkDocs Material** | `168 940 B` → **`68 641 B`** | **-59,4%** | `234 ms` → **`163 ms` (1,4×)** *(32 vs 14 images)* |
| **Nextra v4** (Tailwind v4) | `86 790 B` → **`48 014 B`** | **-44,7%** | `23 ms` → **`12 ms` (1,9×)** |
| **Sphinx** | `57 608 B` → **`32 216 B`** | **-44,1%** | `18 ms` → **`7 ms` (2,6×)** |
| **Astro Starlight** | `96 701 B` → **`58 223 B`** | **-39,8%** | `78 ms` → **`20 ms` (3,9×)** |

## 3. Comparaison visuelle côte à côte (Live `https://docusaurus.io/docs`)

### Couverture (Page 1)
| Avant (`v1.4.0` — Puppeteer + PNG) | Après (`v2.0.0` — Pure Blood + `bloodpdf` + SVG vectoriel) |
| :---: | :---: |
| ![Avant page 1](docs/avant-apres/before-live-01.png) | ![Après page 1](docs/avant-apres/after-sitecss-01.png) |

### Table des matières (Page 2)
| Avant (`v1.4.0` — Chrome, 2 pages) | Après (`v2.0.0` — Pure Blood + `--includeSiteCss`, 2 pages) |
| :---: | :---: |
| ![Avant page 2](docs/avant-apres/before-live-02.png) | ![Après page 2](docs/avant-apres/after-sitecss-02.png) |

### Contenu (Page 4 — Introduction, emojis, bannière SVG, blocs de code)
| Avant (`v1.4.0` — Puppeteer + Chrome, 20,92 s) | Après (`v2.0.0` — Pure Blood + `--includeSiteCss`, 1,01 s) |
| :---: | :---: |
| ![Avant contenu](docs/avant-apres/before-live-04.png) | ![Après contenu](docs/avant-apres/after-sitecss-04.png) |
