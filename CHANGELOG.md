# Changelog

## [2.0.0](https://github.com/jean-humann/docs-to-pdf/compare/v1.4.0...v2.0.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* Pure-Blood docs-to-pdf v2.0.0 (bloodpdf) + zero-dep npm wrapper ([#827](https://github.com/jean-humann/docs-to-pdf/issues/827))

### Features

* Pure-Blood docs-to-pdf v2.0.0 (bloodpdf) + zero-dep npm wrapper ([#827](https://github.com/jean-humann/docs-to-pdf/issues/827)) ([be48304](https://github.com/jean-humann/docs-to-pdf/commit/be48304875b32e124d6a244c3fa50e97b54f8317))

## [1.4.0](https://github.com/jean-humann/docs-to-pdf/compare/v1.3.0...v1.4.0) (2026-05-31)


### Features

* make in-PDF hyperlinks jump to the target heading ([#605](https://github.com/jean-humann/docs-to-pdf/issues/605)) ([be2791c](https://github.com/jean-humann/docs-to-pdf/commit/be2791c0dead31e70e3547c455a16a192b235392)), closes [#336](https://github.com/jean-humann/docs-to-pdf/issues/336)

## [1.3.0](https://github.com/jean-humann/docs-to-pdf/compare/v1.2.0...v1.3.0) (2026-05-31)


### Features

* add --excludeCoverPageHeaderFooter to omit header/footer on the cover ([#603](https://github.com/jean-humann/docs-to-pdf/issues/603)) ([dcb265e](https://github.com/jean-humann/docs-to-pdf/commit/dcb265eab96886e8f79d044cc028d6a83b3a8340)), closes [#582](https://github.com/jean-humann/docs-to-pdf/issues/582)
* avoid page breaks immediately after headings ([#600](https://github.com/jean-humann/docs-to-pdf/issues/600)) ([cec4b8a](https://github.com/jean-humann/docs-to-pdf/commit/cec4b8a47415871a890a5b7bbc1858845ab8181f)), closes [#275](https://github.com/jean-humann/docs-to-pdf/issues/275)


### Bug Fixes

* restore CLI options dropped in the PDF outline refactor ([#601](https://github.com/jean-humann/docs-to-pdf/issues/601)) ([40eddd6](https://github.com/jean-humann/docs-to-pdf/commit/40eddd6c64c45c9d03d7d83a7e73d926b774f587))

## [1.2.0](https://github.com/jean-humann/docs-to-pdf/compare/v1.1.0...v1.2.0) (2026-05-31)


### Features

* add PDF outline/bookmarks from HTML headings ([#532](https://github.com/jean-humann/docs-to-pdf/issues/532)) ([5f0c80a](https://github.com/jean-humann/docs-to-pdf/commit/5f0c80a804d3a836ddf949fcaef67c0751817c67))
* **details:** skip already open details elements in openDetails function ([#581](https://github.com/jean-humann/docs-to-pdf/issues/581)) ([07a87e0](https://github.com/jean-humann/docs-to-pdf/commit/07a87e0a6f0c0b21048f97611fca9a5978d14568))


### Bug Fixes

* correct CLI option parsing and crawl edge cases ([#593](https://github.com/jean-humann/docs-to-pdf/issues/593)) ([50e1362](https://github.com/jean-humann/docs-to-pdf/commit/50e1362856aa0d517c04becb0c1240021137ac37))
* redact basic-auth password in debug logging ([#594](https://github.com/jean-humann/docs-to-pdf/issues/594)) ([9ecb003](https://github.com/jean-humann/docs-to-pdf/commit/9ecb00349b4ccd852cb0aad73025649a23f4607b))
* restore CommonJS compatibility for ESM-only dependencies ([#597](https://github.com/jean-humann/docs-to-pdf/issues/597)) ([f399f90](https://github.com/jean-humann/docs-to-pdf/commit/f399f90e70e75e4c1a402d6ff27db37a74a18b1a)), closes [#562](https://github.com/jean-humann/docs-to-pdf/issues/562)

## [1.1.0](https://github.com/jean-humann/docs-to-pdf/compare/v1.0.0...v1.1.0) (2025-10-23)


### Features

* add iframe content extraction support ([#527](https://github.com/jean-humann/docs-to-pdf/issues/527)) ([694d63e](https://github.com/jean-humann/docs-to-pdf/commit/694d63e04f1d34894bc9da300e59e98ea75c7087))


### Bug Fixes

* preserve aspect ratio for non-square cover images ([#525](https://github.com/jean-humann/docs-to-pdf/issues/525)) ([369f047](https://github.com/jean-humann/docs-to-pdf/commit/369f047ed84ef6d212fbd34c949b4f1783a8182a)), closes [#274](https://github.com/jean-humann/docs-to-pdf/issues/274)

## [1.0.0](https://github.com/jean-humann/docs-to-pdf/compare/v0.6.2...v1.0.0) (2025-10-22)

### ⚠ BREAKING CHANGES

- Minimum Node.js version is now 20.0.0 (previously 18.0.0). Projects using Node.js 18 or 19 must upgrade to continue using this package.

### Features

- add docusaurus command ([#212](https://github.com/jean-humann/docs-to-pdf/issues/212)) ([7b015c5](https://github.com/jean-humann/docs-to-pdf/commit/7b015c54be25705cabf5cb1d1b665bd66c151d94))
- **auth:** add HTTP Basic Authentication support ([3d689fd](https://github.com/jean-humann/docs-to-pdf/commit/3d689fdd7e0bf99793b32164196d6a299877bee8))
- modernize tooling and add comprehensive Docker testing ([#487](https://github.com/jean-humann/docs-to-pdf/issues/487)) ([64929a3](https://github.com/jean-humann/docs-to-pdf/commit/64929a38b50ac4e684b95aec7f9bbf1b9958ef71))

## [0.6.2](https://github.com/jean-humann/docs-to-pdf/compare/v0.6.1...v0.6.2) (2023-08-22)

### Bug Fixes

- **docker:** publish workflow ([#217](https://github.com/jean-humann/docs-to-pdf/issues/217)) ([67eb3c7](https://github.com/jean-humann/docs-to-pdf/commit/67eb3c7e7763d81eaca15f87f66ccac02cda35db))

## [0.6.1](https://github.com/jean-humann/docs-to-pdf/compare/v0.6.0...v0.6.1) (2023-08-19)

### Bug Fixes

- properly locate chrome for puppeteer ([#210](https://github.com/jean-humann/docs-to-pdf/issues/210)) ([c32bf33](https://github.com/jean-humann/docs-to-pdf/commit/c32bf33ea2c053bd97a6d27fda858994a74b723f))

## [0.6.0](https://github.com/jean-humann/docs-to-pdf/compare/v0.5.1...v0.6.0) (2023-08-18)

### Features

- add option to restrict URL paths ([#202](https://github.com/jean-humann/docs-to-pdf/issues/202)) ([4e38c14](https://github.com/jean-humann/docs-to-pdf/commit/4e38c14987b46078fa9f0ec9e59942925482510d))
- **docker:** add debian image ([#186](https://github.com/jean-humann/docs-to-pdf/issues/186)) ([0fc0056](https://github.com/jean-humann/docs-to-pdf/commit/0fc00569c716d6d311556bb9780915946a4fc940))

### Bug Fixes

- details not opened in PDF ([#203](https://github.com/jean-humann/docs-to-pdf/issues/203)) ([3dea229](https://github.com/jean-humann/docs-to-pdf/commit/3dea22996543e5f88614634afc90913a45682e51))

## [0.5.1](https://github.com/jean-humann/docs-to-pdf/compare/v0.5.0...v0.5.1) (2023-08-09)

### Bug Fixes

- add puppeteer dependencie ([#181](https://github.com/jean-humann/docs-to-pdf/issues/181)) ([e3afecc](https://github.com/jean-humann/docs-to-pdf/commit/e3afecced6b26072aaffc115b7da3d7c7bbcb7f4))

## [0.5.0](https://github.com/jean-humann/docs-to-pdf/compare/v0.4.0...v0.5.0) (2023-08-08)

### Features

- **generatePDF:** add option --baseUrl ([#167](https://github.com/jean-humann/docs-to-pdf/issues/167)) ([131517b](https://github.com/jean-humann/docs-to-pdf/commit/131517be69c49e0383e93f7124842afea078da96))

## [0.4.0](https://github.com/jean-humann/docs-to-pdf/compare/v0.3.1...v0.4.0) (2023-08-08)

### Features

- **cli:** Add Option --filterKeyword ([#165](https://github.com/jean-humann/docs-to-pdf/issues/165)) ([2d0cd5a](https://github.com/jean-humann/docs-to-pdf/commit/2d0cd5a74c639e24a3c1ccabadbc7377a4867e53))

### Bug Fixes

- **generatePDF:** Ignore pdf requests ([#166](https://github.com/jean-humann/docs-to-pdf/issues/166)) ([9b80eb0](https://github.com/jean-humann/docs-to-pdf/commit/9b80eb0898b1a1df2674db33fa42246350da8107))

## [0.3.1](https://github.com/jean-humann/docs-to-pdf/compare/v0.3.0...v0.3.1) (2023-07-25)

### Bug Fixes

- clean puppeteer_dev_chrome_profile ([#133](https://github.com/jean-humann/docs-to-pdf/issues/133)) ([5e42856](https://github.com/jean-humann/docs-to-pdf/commit/5e42856988550de459b122369704f048120a91a4))

## [0.3.0](https://github.com/jean-humann/docs-to-pdf/compare/v0.2.4...v0.3.0) (2023-05-24)

### Features

- **docker:** add docker image ([#58](https://github.com/jean-humann/docs-to-pdf/issues/58)) ([5432c88](https://github.com/jean-humann/docs-to-pdf/commit/5432c88b5181d424a6169eb942a7c803eddd6cab))

### Bug Fixes

- **docker:** add permissions GITHUB_TOKEN ([#60](https://github.com/jean-humann/docs-to-pdf/issues/60)) ([2cd141d](https://github.com/jean-humann/docs-to-pdf/commit/2cd141da5c6f72ea564bb1a29677439832c4835e))

## [0.2.4](https://github.com/jean-humann/docs-to-pdf/compare/v0.2.3...v0.2.4) (2023-05-23)

### Bug Fixes

- **publish:** add build step ([#56](https://github.com/jean-humann/docs-to-pdf/issues/56)) ([dd16d42](https://github.com/jean-humann/docs-to-pdf/commit/dd16d421173f9788c6520b9888faea6b901b061f))

## [0.2.3](https://github.com/jean-humann/docs-to-pdf/compare/v0.2.2...v0.2.3) (2023-05-23)

### Bug Fixes

- **publish:** change build in lib ([#54](https://github.com/jean-humann/docs-to-pdf/issues/54)) ([e491659](https://github.com/jean-humann/docs-to-pdf/commit/e491659a638e4072cc01b44b9de30bfd6226e80f))

## [0.2.2](https://github.com/jean-humann/docs-to-pdf/compare/v0.2.1...v0.2.2) (2023-05-23)

### Bug Fixes

- **publish:** add !build in .npmignore ([#52](https://github.com/jean-humann/docs-to-pdf/issues/52)) ([929295a](https://github.com/jean-humann/docs-to-pdf/commit/929295acf8de6bdefeb08dd5538f82e8daf3b137))

## [0.2.1](https://github.com/jean-humann/docs-to-pdf/compare/v0.2.0...v0.2.1) (2023-05-23)

### Bug Fixes

- **publish:** add .npmignore ([#48](https://github.com/jean-humann/docs-to-pdf/issues/48)) ([65ea60b](https://github.com/jean-humann/docs-to-pdf/commit/65ea60ba324b82d3c6ff5956fe40e15cf4c82657))

## [0.2.0](https://github.com/jean-humann/docs-to-pdf/compare/v0.1.3...v0.2.0) (2023-05-19)

### Features

- **cover:** remove png restriction on cover image ([#38](https://github.com/jean-humann/docs-to-pdf/issues/38)) ([5bf1a69](https://github.com/jean-humann/docs-to-pdf/commit/5bf1a69a64020c9e38f9edd162127689a60c2d17))

## [0.1.3](https://github.com/jean-humann/docs-to-pdf/compare/v0.1.2...v0.1.3) (2023-05-17)

### Bug Fixes

- **utils:** improve sanitization ([#19](https://github.com/jean-humann/docs-to-pdf/issues/19)) ([2fee3ca](https://github.com/jean-humann/docs-to-pdf/commit/2fee3ca94b133ab496a567be4bb695a26248d076))

## [0.1.2](https://github.com/jean-humann/docs-to-pdf/compare/v0.1.1...v0.1.2) (2023-05-17)

### Bug Fixes

- add puppeteer protocolTimeout BrowserConnectOptions ([#26](https://github.com/jean-humann/docs-to-pdf/issues/26)) ([1a72370](https://github.com/jean-humann/docs-to-pdf/commit/1a723706c40e409a8305828f1991f6f4830f8c7f))

## [0.1.1](https://github.com/jean-humann/docs-to-pdf/compare/0.1.0...v0.1.1) (2023-05-11)

### Bug Fixes

- add release-please ([#4](https://github.com/jean-humann/docs-to-pdf/issues/4)) ([b24b19c](https://github.com/jean-humann/docs-to-pdf/commit/b24b19c4b1172a27746118cd27ff83acd239cd39))
- missing dependencies ([#3](https://github.com/jean-humann/docs-to-pdf/issues/3)) ([d8e6367](https://github.com/jean-humann/docs-to-pdf/commit/d8e63677adac94d2d9a43c46d9ce5c94a84cb378))
- **release-please:** remove manifest ([#6](https://github.com/jean-humann/docs-to-pdf/issues/6)) ([5827d78](https://github.com/jean-humann/docs-to-pdf/commit/5827d789831438fc01dd3b158847febf8c6af8e6))
- **vscode:** remove .vscode settings ([#5](https://github.com/jean-humann/docs-to-pdf/issues/5)) ([57f3557](https://github.com/jean-humann/docs-to-pdf/commit/57f3557909da02bbb3b7711b9a9ee38ecac57ee9))
