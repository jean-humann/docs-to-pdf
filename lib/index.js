'use strict';

const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { ensureBinary, getBinaryPath } = require('./binary');

const execFileAsync = promisify(execFile);

const STRING_OPTIONS = [
  ['docsDir', '--docsDir'],
  ['contentSelector', '--contentSelector'],
  ['outputPDFFilename', '--outputPDFFilename'],
  ['paperFormat', '--paperFormat'],
  ['coverTitle', '--coverTitle'],
  ['coverImage', '--coverImage'],
  ['coverSub', '--coverSub'],
  ['headerTemplate', '--headerTemplate'],
  ['footerTemplate', '--footerTemplate'],
  ['filterKeyword', '--filterKeyword'],
  ['baseUrl', '--baseUrl'],
  ['httpAuthUser', '--httpAuthUser'],
  ['httpAuthPassword', '--httpAuthPassword'],
  ['dumpHtml', '--dumpHtml'],
];

const ALLOW_EMPTY_STRING_OPTIONS = [
  ['tocTitle', '--tocTitle'],
  ['cssStyle', '--cssStyle'],
];

const NUMBER_OPTIONS = [
  ['protocolTimeout', '--protocolTimeout'],
  ['timeout', '--timeout'],
  ['maxPages', '--maxPages'],
];

const BOOLEAN_FLAGS = [
  ['landscape', '--landscape'],
  ['disableCover', '--disableCover'],
  ['disableTOC', '--disableTOC'],
  ['excludeCoverPageHeaderFooter', '--excludeCoverPageHeaderFooter'],
  ['restrictPaths', '--restrictPaths'],
  ['extractIframes', '--extractIframes'],
  ['noInternalLinks', '--noInternalLinks'],
  ['includeSiteCss', '--includeSiteCss'],
  ['debug', '--debug'],
  ['json', '--json'],
];

function formatPdfMargin(margin) {
  if (margin === undefined || margin === null || margin === '') return null;
  if (typeof margin === 'string' || typeof margin === 'number') {
    return String(margin);
  }
  if (typeof margin === 'object') {
    const hasAny =
      margin.top !== undefined ||
      margin.right !== undefined ||
      margin.bottom !== undefined ||
      margin.left !== undefined;
    if (!hasAny) return null;
    const top = margin.top ?? 0;
    const right = margin.right ?? 0;
    const bottom = margin.bottom ?? 0;
    const left = margin.left ?? 0;
    return `${top},${right},${bottom},${left}`;
  }
  return String(margin);
}

function pushCsv(args, flag, value, allowEmpty = false) {
  if (value === undefined || value === null) return;
  if (Array.isArray(value)) {
    const filtered = value.map((v) => String(v).trim()).filter(Boolean);
    if (filtered.length > 0 || allowEmpty) {
      args.push(flag, filtered.join(','));
    }
    return;
  }
  const str = String(value).trim();
  if (str || allowEmpty) {
    args.push(flag, str);
  }
}

function appendMappedOptions(args, opts) {
  for (const [key, flag] of STRING_OPTIONS) {
    if (opts[key]) args.push(flag, String(opts[key]));
  }
  for (const [key, flag] of ALLOW_EMPTY_STRING_OPTIONS) {
    if (opts[key] !== undefined && opts[key] !== null) {
      args.push(flag, String(opts[key]));
    }
  }
  for (const [key, flag] of NUMBER_OPTIONS) {
    if (opts[key] !== undefined && opts[key] !== null) {
      args.push(flag, String(opts[key]));
    }
  }
  for (const [key, flag] of BOOLEAN_FLAGS) {
    if (opts[key]) args.push(flag);
  }
}

function buildCoreArgs(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const args = [];

  if (opts.pdfFormat) {
    throw new Error('--pdfFormat is deprecated, use --paperFormat');
  }

  pushCsv(args, '--initialDocURLs', opts.initialDocURLs);
  pushCsv(args, '--excludeURLs', opts.excludeURLs);
  pushCsv(args, '--excludeSelectors', opts.excludeSelectors, true);
  pushCsv(args, '--excludePaths', opts.excludePaths);

  if (opts.paginationSelector !== undefined && opts.paginationSelector !== null) {
    args.push('--paginationSelector', String(opts.paginationSelector));
  }

  const margin = formatPdfMargin(opts.pdfMargin);
  if (margin !== null) args.push('--pdfMargin', margin);

  appendMappedOptions(args, opts);

  if (opts.openDetail === false) {
    args.push('--noOpenDetail');
  } else if (opts.openDetail === true) {
    args.push('--openDetail');
  }

  if (Array.isArray(opts.fonts)) {
    for (const font of opts.fonts) {
      args.push('--font', String(font));
    }
  }

  return args;
}

function buildDocusaurusArgs(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const args = ['docusaurus'];
  if (opts.version !== undefined && opts.version !== null) {
    args.push('--version', String(opts.version));
  }
  return args.concat(buildCoreArgs(opts));
}

function redactSingleUrl(segment) {
  const trimmed = segment.trim();
  if (!trimmed.includes('://') || !trimmed.includes('@')) return segment;
  try {
    const parsed = new URL(trimmed);
    if (parsed.username || parsed.password) {
      parsed.username = '***';
      parsed.password = '***';
      return parsed.toString();
    }
  } catch {
    // Non-URL segment; return unchanged
  }
  return segment;
}

function redactUrlUserinfo(token) {
  if (!token.includes('://') || !token.includes('@')) return token;
  let prefix = '';
  let body = token;
  if (token.startsWith('--')) {
    const eq = token.indexOf('=');
    if (eq !== -1) {
      prefix = token.slice(0, eq + 1);
      body = token.slice(eq + 1);
    }
  }
  if (body.includes(',')) {
    return prefix + body.split(',').map(redactSingleUrl).join(',');
  }
  return prefix + redactSingleUrl(body);
}

function redactArgs(args) {
  const out = [];
  for (let i = 0; i < args.length; i += 1) {
    const a = String(args[i]);
    if (a === '--httpAuthPassword' || a === '--httpAuthUser') {
      out.push(a);
      if (i + 1 < args.length) {
        out.push('***');
        i += 1;
      }
    } else if (a.startsWith('--httpAuthPassword=')) {
      out.push('--httpAuthPassword=***');
    } else if (a.startsWith('--httpAuthUser=')) {
      out.push('--httpAuthUser=***');
    } else {
      out.push(redactUrlUserinfo(a));
    }
  }
  return out;
}

/**
 * Moves HTTP Basic Auth credentials out of argv into child environment variables
 * so secrets are never exposed in process listings (`ps` / `/proc/<pid>/cmdline`).
 */
function extractAuthEnv(args) {
  const cleanArgs = [];
  const env = { ...process.env };
  for (let i = 0; i < args.length; i += 1) {
    const a = String(args[i]);
    if (a === '--httpAuthUser' && i + 1 < args.length) {
      env.DOCS_TO_PDF_HTTP_AUTH_USER = String(args[i + 1]);
      i += 1;
    } else if (a.startsWith('--httpAuthUser=')) {
      env.DOCS_TO_PDF_HTTP_AUTH_USER = a.slice('--httpAuthUser='.length);
    } else if (a === '--httpAuthPassword' && i + 1 < args.length) {
      env.DOCS_TO_PDF_HTTP_AUTH_PASSWORD = String(args[i + 1]);
      i += 1;
    } else if (a.startsWith('--httpAuthPassword=')) {
      env.DOCS_TO_PDF_HTTP_AUTH_PASSWORD = a.slice('--httpAuthPassword='.length);
    } else {
      cleanArgs.push(a);
    }
  }
  return { cleanArgs, env };
}

async function runBinary(args, extracted = null) {
  const binaryPath = await ensureBinary();
  const { cleanArgs, env } = extracted || extractAuthEnv(args);
  try {
    const { stdout, stderr } = await execFileAsync(binaryPath, cleanArgs, {
      env,
      maxBuffer: 16 * 1024 * 1024,
    });
    return { stdout, stderr };
  } catch (err) {
    const stderr = typeof err.stderr === 'string' ? err.stderr.trim() : '';
    const safeCmd = `${binaryPath} ${redactArgs(cleanArgs).join(' ')}`;
    const msg = stderr || `docs-to-pdf failed (exit ${err.code ?? 'unknown'}): ${safeCmd}`;
    const wrapped = new Error(msg);
    wrapped.code = err.code;
    wrapped.signal = err.signal;
    wrapped.stdout = err.stdout || '';
    wrapped.stderr = err.stderr || '';
    throw wrapped;
  }
}

async function generatePDF(options) {
  const args = buildCoreArgs(options);
  const extracted = extractAuthEnv(args);
  if (extracted.cleanArgs.length === 0) {
    throw new Error('generatePDF requires initialDocURLs or docsDir');
  }
  return runBinary(args, extracted);
}

async function generateDocusaurusPDF(options) {
  return runBinary(buildDocusaurusArgs(options));
}

module.exports = {
  generatePDF,
  generateDocusaurusPDF,
  buildCoreArgs,
  buildDocusaurusArgs,
  ensureBinary,
  getBinaryPath,
};
