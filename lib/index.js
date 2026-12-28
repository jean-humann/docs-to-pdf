'use strict';

const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { ensureBinarySync, getBinaryPath } = require('./binary');

const execFileAsync = promisify(execFile);

function formatPdfMargin(margin) {
  if (!margin) return null;
  if (typeof margin === 'string') return margin;
  if (typeof margin === 'object') {
    const top = margin.top ?? 0;
    const right = margin.right ?? top;
    const bottom = margin.bottom ?? top;
    const left = margin.left ?? right;
    return `${top},${right},${bottom},${left}`;
  }
  return String(margin);
}

function pushCsv(args, flag, value) {
  if (!value) return;
  if (Array.isArray(value)) {
    const filtered = value.map((v) => String(v).trim()).filter(Boolean);
    if (filtered.length > 0) {
      args.push(flag, filtered.join(','));
    }
  } else if (typeof value === 'string' && value.trim()) {
    args.push(flag, value.trim());
  }
}

function buildCoreArgs(options = {}) {
  const args = [];

  if (options.pdfFormat) {
    throw new Error('--pdfFormat is deprecated, use --paperFormat');
  }

  pushCsv(args, '--initialDocURLs', options.initialDocURLs);
  pushCsv(args, '--excludeURLs', options.excludeURLs);
  if (options.contentSelector) args.push('--contentSelector', String(options.contentSelector));
  if (options.paginationSelector !== undefined && options.paginationSelector !== null) {
    args.push('--paginationSelector', String(options.paginationSelector));
  }
  pushCsv(args, '--excludeSelectors', options.excludeSelectors);
  if (options.cssStyle) args.push('--cssStyle', String(options.cssStyle));
  if (options.outputPDFFilename) args.push('--outputPDFFilename', String(options.outputPDFFilename));

  const margin = formatPdfMargin(options.pdfMargin);
  if (margin) args.push('--pdfMargin', margin);

  if (options.paperFormat) args.push('--paperFormat', String(options.paperFormat));
  if (options.landscape) args.push('--landscape');
  if (options.coverTitle) args.push('--coverTitle', String(options.coverTitle));
  if (options.coverImage) args.push('--coverImage', String(options.coverImage));
  if (options.coverSub) args.push('--coverSub', String(options.coverSub));
  if (options.tocTitle) args.push('--tocTitle', String(options.tocTitle));
  if (options.disableCover) args.push('--disableCover');
  if (options.disableTOC) args.push('--disableTOC');
  if (options.headerTemplate) args.push('--headerTemplate', String(options.headerTemplate));
  if (options.footerTemplate) args.push('--footerTemplate', String(options.footerTemplate));
  if (options.excludeCoverPageHeaderFooter) args.push('--excludeCoverPageHeaderFooter');
  if (options.filterKeyword) args.push('--filterKeyword', String(options.filterKeyword));
  if (options.baseUrl) args.push('--baseUrl', String(options.baseUrl));
  pushCsv(args, '--excludePaths', options.excludePaths);
  if (options.restrictPaths) args.push('--restrictPaths');
  if (options.openDetail === false) {
    args.push('--noOpenDetail');
  } else if (options.openDetail === true) {
    args.push('--openDetail');
  }
  if (options.extractIframes) args.push('--extractIframes');
  if (options.noInternalLinks) args.push('--noInternalLinks');
  if (options.includeSiteCss) args.push('--includeSiteCss');
  if (options.httpAuthUser) args.push('--httpAuthUser', String(options.httpAuthUser));
  if (options.httpAuthPassword) args.push('--httpAuthPassword', String(options.httpAuthPassword));
  if (options.protocolTimeout) args.push('--protocolTimeout', String(options.protocolTimeout));
  if (options.timeout) args.push('--timeout', String(options.timeout));
  if (options.maxPages) args.push('--maxPages', String(options.maxPages));
  if (options.debug) args.push('--debug');
  if (options.json) args.push('--json');
  if (options.dumpHtml) args.push('--dumpHtml', String(options.dumpHtml));
  if (Array.isArray(options.fonts)) {
    for (const font of options.fonts) {
      args.push('--font', String(font));
    }
  }

  return args;
}

function buildDocusaurusArgs(options = {}) {
  const args = ['docusaurus'];
  if (options.version !== undefined && options.version !== null) {
    args.push('--version', String(options.version));
  }
  if (options.docsDir) {
    args.push('--docsDir', String(options.docsDir));
  }
  return args.concat(buildCoreArgs(options));
}

async function runBinary(args) {
  const binaryPath = await ensureBinarySync();
  const { stdout, stderr } = await execFileAsync(binaryPath, args, {
    maxBuffer: 16 * 1024 * 1024,
  });
  return { stdout, stderr };
}

async function generatePDF(options) {
  const args = buildCoreArgs(options);
  return runBinary(args);
}

async function generateDocusaurusPDF(options) {
  const args = buildDocusaurusArgs(options);
  return runBinary(args);
}

module.exports = {
  generatePDF,
  generateDocusaurusPDF,
  buildCoreArgs,
  buildDocusaurusArgs,
  ensureBinary: ensureBinarySync,
  getBinaryPath,
};
