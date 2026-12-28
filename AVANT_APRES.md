# Avant / Après — `docs-to-pdf` v1.4.0 (Node + Puppeteer) vs v2.0.0 (Pure Blood + `bloodpdf`)

Benchmark reproductible exécuté sur **Apple Silicon (macOS arm64)** sur les **5 mêmes pages réelles de Docusaurus v3** (`https://docusaurus.io/docs`, `/docs/category/getting-started`, `/docs/installation`, `/docs/configuration`, `/docs/playground`) avec couverture, table des matières (43 entrées), réécriture des liens internes PDF (`#336`), sommaire `/Outlines`, prétraitement SVG `<style>`, emojis vectoriels inline et rendu fidèle au thème du site (`--includeSiteCss`).

## 1. Métriques mesurées (Avant vs Après — post-revue 3 rounds)

| Métrique | **Avant** (`master` v1.4.0 — Node.js + Puppeteer + Chrome + `pdf-lib`) | **Après** (`feat/blood` v2.0.0 — mode défaut) | **Après** (`feat/blood` v2.0.0 — `--includeSiteCss`) | Gain (défaut / Site CSS) |
| --- | ---: | ---: | ---: | ---: |
| **Build local `--docsDir` (5 pages)** | ~19,58 s (serveur Express + Chrome) | **50,3 ms** (`6 ms` FS + `2 ms` assemble + `27 ms` rendu) | **78,9 ms** (`8 ms` FS + `2 ms` assemble + `56 ms` rendu) | **390× / 248× plus rapide** |
| **HTTP local (5 pages identiques)** | **19,58 s** (19 576 ms) | **56,8 ms** (`12 ms` HTTP + `2 ms` assemble + `28 ms` rendu) | **88,8 ms** (`11 ms` HTTP + `3 ms` assemble + `60 ms` rendu) | **344× / 221× plus rapide** |
| **HTTPS live (`docusaurus.io`, 5 pages)** | **20,92 s** (20 922 ms) | **1,18 s** (`1 133 ms` HTTPS + `2 ms` assemble + `28 ms` rendu) | **1,73 s** (`1 648 ms` HTTPS + `2 ms` assemble + `61 ms` rendu) | **17,7× / 12,1× plus rapide** |
| **Démarrage à froid (`--vers`)** | **192,3 ms** | **4,77 ms** | **4,77 ms** | **40,3× plus rapide** |
| **Temps CPU (user + sys, 5 pages)** | **5,81 s** (local) / **5,26 s** (live) | **0,03 s** (local) / **0,15 s** (live) | **0,06 s** (local) / **0,18 s** (live) | **194× / 97× moins de CPU (local)** |
| **Mémoire pic (Max RSS)** | **2 537 Mo** (local) / **1 726 Mo** (live) | **55,2 Mo** (local) / **68,3 Mo** (live) | **59,3 Mo** (local) / **73,9 Mo** (live) | **46× / 43× moins de RAM (local)** |
| **Empreinte disque / déploiement** | **241,3 Mo `node_modules` + ~1,5 Go Chrome** (~1,74 Go) | **3,69 Mo** binaire natif unique | **3,69 Mo** binaire natif unique | **~470× plus léger** |
| **Taille du PDF généré (live 5 pages)** | **2,01 Mo** (27 pages) | **234 Ko** (24 pages) | **304 Ko** (28 pages) | **8,8× / 6,8× plus léger** |

## 2. Qualité graphique & Architecture (100% générique, 0 hardcoding)

| Aspect | **Avant** (TypeScript / Node / Puppeteer) | **Après** (100% Pure Blood + `bloodpdf`) |
| --- | --- | --- |
| **Moteur de rendu PDF** | Headless Chromium (C++/Blink/Skia) piloté via CDP | `bloodpdf 1.0.0` (`caps: []`, 0 `unsafe`, PDF 1.7 déterministe) |
| **SVG internes & externes (`<style>`)** | Rendu via Blink | **`svg_prep.blood`** : inline automatiquement les règles `<style>` (`.class`, `#id`, balises), normalise `opacity=".xxx"` et synthétise `viewBox` (compatible tous sites) |
| **Emojis couleur dans les docs** | Bitmaps système Chrome | **`emoji.blood`** : icônes `<svg>` 100% vectorielles inline (0 tofu `□`, `/Outlines` texte propre) |
| **Mode `--includeSiteCss` générique** | CSS chargé par Chrome | Filtre structurel `::-webkit-scrollbar*`/`::-moz-scrollbar*`, extraction automatique de la couleur primaire (`--ifm-*`, `--vp-*`, `--md-*`, `--sl-*`, `--color-primary`, etc.), durcissement print générique (tableaux, `<pre><code>`, ancres, dark-mode) |
| **Signets PDF (`/Outlines`)** | ~450 lignes de script injecté dans Chrome + patching binaire `pdf-lib` | **Natif et automatique** dans `bloodpdf` sur `<h1>`–`<h6>` |
| **Couverture sans header/footer** | Double rendu Puppeteer + `swapLeadingCoverPages` via `pdf-lib` | **CSS3 natif** `@page :first { @top-center { content: none; } }` |
| **Mode `--docsDir` local** | Serveur HTTP Express éphémère (`port 3000..3010`) + crawl localhost | Lecture directe `std.sys.Fs` (0 serveur, 0 port, 6 ms) |
| **Tests & lint** | Jest + JSDOM + serveur HTTP + mocks Puppeteer | `blood test` 100% offline (`http.Client.Stub` + `std.sys.MemFs`), **13/13 pass, 0 lint** |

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
| Avant (`v1.4.0` — Puppeteer + Chrome, 20,92 s) | Après (`v2.0.0` — Pure Blood + `--includeSiteCss`, 1,73 s) |
| :---: | :---: |
| ![Avant contenu](docs/avant-apres/before-live-04.png) | ![Après contenu](docs/avant-apres/after-sitecss-04.png) |
