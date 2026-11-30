import fs from 'node:fs';
import path from 'node:path';
import { analyzeAgentInstruction } from '../agent-formats/analyzer';
import { classifyDocument } from '../agent-formats/registry';
import { DocumentParseCache } from '../cache/LruCache';
import { renderMarkdownDocument, type RenderedMarkdown } from '../markdown/renderer';
import { scanDocumentSecurity, type SecurityScanOptions } from '../security/scanner';
import { validateWorkspacePath } from './pathGuard';
import type { DiscoveredFileDto, LoadedDocumentDto } from '../../shared/ipc';

export const MAX_RENDER_BYTES = 2 * 1024 * 1024; // 2 MB large-file guard

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const SUPPORTED_IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.svg',
]);

export function resolveWorkspaceImagesInHtml(
  html: string,
  docDir: string,
  workspaceRoots: readonly string[],
  toWebviewUri: (canonicalFsPath: string) => string
): string {
  return html.replace(/<img\s+([^>]*?)src="([^"]+)"([^>]*)>/gi, (full, pre: string, rawSrc: string, post: string) => {
    const trimmed = rawSrc.trim();
    if (/^(?:https?:|data:|vscode-webview-resource:)/i.test(trimmed)) {
      return full;
    }

    const decodedSrc = decodeURIComponent(trimmed.split('?')[0]?.split('#')[0] ?? trimmed);
    const candidates: string[] = [];

    // 1. Root-relative paths (/images/...) resolved against each workspace root
    if (decodedSrc.startsWith('/') || decodedSrc.startsWith('\\')) {
      const stripped = decodedSrc.replace(/^[/\\]+/, '');
      for (const root of workspaceRoots) {
        candidates.push(path.resolve(root, stripped));
      }
    } else {
      // 2. Document-relative path
      candidates.push(path.resolve(docDir, decodedSrc));
      // 3. Fallback: also check workspace roots for root-relative paths written without leading slash
      for (const root of workspaceRoots) {
        candidates.push(path.resolve(root, decodedSrc));
      }
    }

    for (const candidate of candidates) {
      try {
        const validated = validateWorkspacePath(candidate, workspaceRoots, {
          requireExists: true,
        });
        const ext = path.extname(validated.canonicalPath).toLowerCase();
        if (SUPPORTED_IMAGE_EXTENSIONS.has(ext)) {
          const webviewSrc = toWebviewUri(validated.canonicalPath);
          return `<img ${pre}src="${escapeHtml(webviewSrc)}"${post}>`;
        }
      } catch {
        // Continue checking other candidates
      }
    }

    return `<span class="missing-image" title="Missing or blocked workspace image">[Image unavailable: ${escapeHtml(trimmed)}]</span>`;
  });
}

export interface LoadDocumentOptions {
  targetFsPath: string;
  workspaceRoots: readonly { name: string; fsPath: string; toUri: (p: string) => string }[];
  toWebviewUri: (canonicalFsPath: string) => string;
  cache?: DocumentParseCache<RenderedMarkdown>;
  allDiscoveredFiles?: readonly Pick<DiscoveredFileDto, 'uri' | 'relativePath' | 'formatId'>[];
  anchor?: string;
  forceRefresh?: boolean;
  securityOptions?: SecurityScanOptions;
}

export async function loadWorkspaceDocument(
  options: LoadDocumentOptions
): Promise<LoadedDocumentDto> {
  const rootPaths = options.workspaceRoots.map((r) => r.fsPath);
  const validated = validateWorkspacePath(options.targetFsPath, rootPaths, {
    requireExists: true,
  });

  const stat = await fs.promises.stat(validated.canonicalPath);
  const rootInfo =
    options.workspaceRoots.find(
      (r) => path.resolve(r.fsPath).toLowerCase() === path.resolve(validated.workspaceRoot).toLowerCase()
    ) ?? options.workspaceRoots[0];

  const workspaceName = rootInfo?.name ?? 'Workspace';
  const relativePath = rootInfo
    ? path.relative(rootInfo.fsPath, validated.canonicalPath).replace(/\\/g, '/')
    : path.basename(validated.canonicalPath);
  const fileName = path.basename(validated.canonicalPath);
  const uri = rootInfo ? rootInfo.toUri(validated.canonicalPath) : validated.canonicalPath;
  const classification = classifyDocument(relativePath) ?? {
    formatId: 'general-markdown',
    formatLabel: 'Markdown',
    category: 'markdown' as const,
  };

  const isLargeFile = stat.size > MAX_RENDER_BYTES;
  if (isLargeFile) {
    const fd = await fs.promises.open(validated.canonicalPath, 'r');
    try {
      const sliceSize = 64 * 1024;
      const buf = Buffer.alloc(sliceSize);
      const { bytesRead } = await fd.read(buf, 0, sliceSize, 0);
      const partialSource = buf.subarray(0, bytesRead).toString('utf8');
      return {
        uri,
        fileName,
        relativePath,
        workspaceName,
        category: classification.category,
        formatId: classification.formatId,
        formatLabel: classification.formatLabel,
        sizeBytes: stat.size,
        mtimeMs: stat.mtimeMs,
        lineCount: partialSource.split(/\r?\n/).length,
        wordCount: partialSource.trim().split(/\s+/).filter(Boolean).length,
        rawSource: `${partialSource}\n\n[Truncated preview: file exceeds 2 MB limit]`,
        html: `<div class="large-file-notice"><p>This file is ${(stat.size / (1024 * 1024)).toFixed(2)} MB (exceeds the 2 MB preview limit). Switch to <strong>Source</strong> mode or open the original file in the host editor.</p></div>`,
        toc: [],
        frontmatter: { hasFrontmatter: false, data: {}, warnings: [] },
        hasMermaid: false,
        isLargeFile: true,
        anchor: options.anchor,
        securityWarnings: [],
      };
    } finally {
      await fd.close();
    }
  }

  const rawSource = await fs.promises.readFile(validated.canonicalPath, 'utf8');
  let rendered = !options.forceRefresh
    ? options.cache?.getIfFresh(uri, stat.mtimeMs)
    : undefined;

  if (!rendered) {
    rendered = renderMarkdownDocument(rawSource);
    options.cache?.set(uri, stat.mtimeMs, rendered);
  }

  const resolvedHtml = resolveWorkspaceImagesInHtml(
    rendered.html,
    path.dirname(validated.canonicalPath),
    rootPaths,
    options.toWebviewUri
  );

  const lineCount = rawSource === '' ? 0 : rawSource.split(/\r?\n/).length;
  const wordCount = rawSource.trim() ? rawSource.trim().split(/\s+/).length : 0;

  const agentMetadata =
    classification.category === 'agent-instruction'
      ? analyzeAgentInstruction(
          classification.formatId,
          relativePath,
          rawSource,
          rendered.frontmatter.data,
          options.allDiscoveredFiles ?? []
        )
      : undefined;

  return {
    uri,
    fileName,
    relativePath,
    workspaceName,
    category: classification.category,
    formatId: classification.formatId,
    formatLabel: classification.formatLabel,
    sizeBytes: stat.size,
    mtimeMs: stat.mtimeMs,
    lineCount,
    wordCount,
    rawSource,
    html: resolvedHtml,
    toc: rendered.toc,
    frontmatter: rendered.frontmatter,
    hasMermaid: rendered.hasMermaid,
    isLargeFile: false,
    anchor: options.anchor,
    agentMetadata,
    securityWarnings: scanDocumentSecurity(rawSource, options.securityOptions),
  };
}
