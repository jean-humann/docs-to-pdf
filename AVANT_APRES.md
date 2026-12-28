# Avant / Après — `docs-to-pdf` v1.4.0 (Node + Puppeteer) vs v2.0.0 (Pure Blood + `bloodpdf`)

Benchmark reproductible exécuté sur **Apple Silicon (macOS arm64)** sur les **5 mêmes pages réelles de Docusaurus v3** (`https://docusaurus.io/docs`, `/docs/category/getting-started`, `/docs/installation`, `/docs/configuration`, `/docs/playground`) avec couverture, table des matières (43 entrées), réécriture des liens internes PDF (`#336`), sommaire `/Outlines` et suppression de l'en-tête/pied-de-page sur la couverture (`--excludeCoverPageHeaderFooter`).

## 1. Métriques mesurées (Avant vs Après)

| Métrique | **Avant** (`master` v1.4.0 — Node.js + Puppeteer + Chrome 159 + `pdf-lib`) | **Après** (`feat/blood` v2.0.0 — Pure Blood + `bloodpdf 1.0.0`) | Gain |
| --- | ---: | ---: | ---: |
| **Build local `--docsDir` (5 pages)** | ~22,67 s (serveur Express + Chrome) | **39 ms** (`9 ms` lecture FS + `2 ms` assemblage + `26 ms` rendu) | **581× plus rapide** |
| **HTTP local (5 pages, identiques)** | **22,67 s** (22 670 ms) | **52 ms** (`23 ms` HTTP + `2 ms` assemblage + `26 ms` rendu) | **436× plus rapide** |
| **HTTPS live (`docusaurus.io`, 5 pages)** | **22,99 s** (22 990 ms) | **1,78 s** (`1 750 ms` HTTPS + `2 ms` assemblage + `27 ms` rendu) | **12,9× plus rapide** |
| **Démarrage à froid (`--vers`)** | **162,8 ms** | **3,45 ms** | **47× plus rapide** |
| **Temps CPU (user + sys, 5 pages)** | **5,93 s** (local) / **5,53 s** (live) | **0,04 s** (local) / **0,18 s** (live) | **148× moins de CPU** |
| **Mémoire pic (Max RSS)** | **2 005 Mo** (local) / **1 724 Mo** (live) | **51,3 Mo** (local) / **64,9 Mo** (live) | **27×–39× moins de RAM** |
| **Empreinte disque / déploiement** | **243 Mo `node_modules` + 1,5 Go Chrome** (~1,74 Go, 739 paquets npm) | **3,6 Mo** binaire natif unique (6 deps Blood vérifiées) | **~480× plus léger** |
| **Taille du PDF généré (live 5 pages)** | **2,14 Mo** (30 pages) | **223 Ko** (22 pages) | **9,6× plus léger** |

## 2. Architecture & Propreté du code

| Aspect | **Avant** (TypeScript / Node / Puppeteer) | **Après** (100% Pure Blood + `bloodpdf`) |
| --- | --- | --- |
| **Moteur de rendu PDF** | Headless Chromium (C++/Blink/Skia) piloté via CDP | `bloodpdf 1.0.0` (`caps: []`, 0 `unsafe`, PDF 1.7 déterministe) |
| **Signets PDF (`/Outlines`)** | ~450 lignes de script injecté dans Chrome + patching binaire `pdf-lib` | **Natif et automatique** dans `bloodpdf` sur `<h1>`–`<h6>` |
| **Couverture sans header/footer** | Double rendu Puppeteer + `swapLeadingCoverPages` via `pdf-lib` | **CSS3 natif** `@page :first { @top-center { content: none; } }` |
| **Mode `--docsDir` local** | Serveur HTTP Express éphémère (`port 3000..3010`) + crawl localhost | Lecture directe `std.sys.Fs` (0 serveur, 0 port, 9 ms) |
| **Images lazy-load** | `puppeteer-autoscroll-down` (scroll simulé dans le navigateur) | Extraction directe `src` / `data-src` / `srcset` + fetch parallèle `http.Client.execute_all` |
| **Logo SVG en couverture** | Non supporté (`*.svg file not working!`) | **Vectoriel natif** inline `<svg>` en couverture et dans le contenu |
| **Sécurité / SSRF** | Chrome complet, 739 dépendances npm, risques SSRF/CVE C++ | Rendu `caps: []` (SSRF mathématiquement impossible) + politique HTTP fail-closed par défaut |
| **Tests** | Jest + JSDOM + serveur HTTP + mocks Puppeteer | `blood test` 100% offline (`http.Client.Stub` + `std.sys.MemFs`), 0 réseau, 10/10 pass, 0 lint |

## 3. Comparaison visuelle (Live `https://docusaurus.io/docs`)

### Couverture (Page 1)
| Avant (`v1.4.0` — Puppeteer + PNG) | Après (`v2.0.0` — Blood + `bloodpdf` + SVG vectoriel) |
| :---: | :---: |
| ![Avant page 1](docs/avant-apres/before-live-01.png) | ![Après page 1](docs/avant-apres/after-live-01.png) |

### Table des matières (Page 2)
| Avant (`v1.4.0` — déborde sur 2 pages, pas de header/footer) | Après (`v2.0.0` — 1 page propre, header + `Page 2 / 22`) |
| :---: | :---: |
| ![Avant page 2](docs/avant-apres/before-live-02.png) | ![Après page 2](docs/avant-apres/after-live-02.png) |

### Contenu (Introduction, badge version, code, admonition TIP)
| Avant (`v1.4.0` — Puppeteer + Chrome) | Après (`v2.0.0` — Pure Blood + `bloodpdf`) |
| :---: | :---: |
| ![Avant contenu](docs/avant-apres/before-live-04.png) | ![Après contenu](docs/avant-apres/after-live-03.png) |
