export type PaperFormat =
  | 'A0'
  | 'A1'
  | 'A2'
  | 'A3'
  | 'A4'
  | 'A5'
  | 'A6'
  | 'Letter'
  | 'Legal'
  | 'Tabloid'
  | 'Ledger';

export interface PDFMarginObject {
  top?: string | number;
  right?: string | number;
  bottom?: string | number;
  left?: string | number;
}

export interface GeneratePDFOptions {
  initialDocURLs?: string[] | string;
  docsDir?: string;
  excludeURLs?: string[] | string;
  contentSelector?: string;
  paginationSelector?: string;
  excludeSelectors?: string[] | string;
  cssStyle?: string;
  outputPDFFilename?: string;
  pdfMargin?: string | number | PDFMarginObject;
  paperFormat?: PaperFormat | string;
  landscape?: boolean;
  coverTitle?: string;
  coverImage?: string;
  coverSub?: string;
  tocTitle?: string;
  disableCover?: boolean;
  disableTOC?: boolean;
  headerTemplate?: string;
  footerTemplate?: string;
  excludeCoverPageHeaderFooter?: boolean;
  filterKeyword?: string;
  baseUrl?: string;
  excludePaths?: string[] | string;
  restrictPaths?: boolean;
  openDetail?: boolean;
  extractIframes?: boolean;
  noInternalLinks?: boolean;
  includeSiteCss?: boolean;
  httpAuthUser?: string;
  httpAuthPassword?: string;
  protocolTimeout?: number;
  timeout?: number;
  maxPages?: number;
  fonts?: string[];
  debug?: boolean;
  json?: boolean;
  dumpHtml?: string;
  /** @deprecated Unused without Chromium; accepted for v1 API compatibility. */
  waitForRender?: number;
  /** @deprecated Unused without Chromium; accepted for v1 API compatibility. */
  puppeteerArgs?: string[] | string;
}

export interface DocusaurusOptions extends GeneratePDFOptions {
  version?: 1 | 2 | 3 | '1' | '2' | '3';
}

export interface BinaryOptions {
  platform?: NodeJS.Platform;
  arch?: string;
  version?: string;
  targetDir?: string;
}

export interface RunResult {
  stdout: string;
  stderr: string;
}

export function generatePDF(options: GeneratePDFOptions): Promise<RunResult>;
export function generateDocusaurusPDF(options: DocusaurusOptions): Promise<RunResult>;
export function buildCoreArgs(options?: GeneratePDFOptions): string[];
export function buildDocusaurusArgs(options?: DocusaurusOptions): string[];
export function ensureBinary(options?: BinaryOptions): Promise<string>;
export function getBinaryPath(options?: BinaryOptions): string | null;
