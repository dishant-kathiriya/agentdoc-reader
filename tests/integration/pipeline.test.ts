import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { DocumentParseCache } from '../../src/core/cache/LruCache';
import { loadWorkspaceDocument } from '../../src/core/file-system/documentLoader';
import type { RenderedMarkdown } from '../../src/core/markdown/renderer';
import { scanWorkspaceFolders } from '../../src/discovery/scanner';

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('End-to-end discovery, load, cache, and large-file guard', () => {
  it('runs discovery -> load -> cache -> invalidation on multi-root fixture', async () => {
    const rootA = createTempDir('ai-doc-int-a-');
    const rootB = createTempDir('ai-doc-int-b-');

    fs.writeFileSync(path.join(rootA, 'AGENTS.md'), '# Root Agents\nSee [Claude](./CLAUDE.md)', 'utf8');
    fs.writeFileSync(path.join(rootA, 'CLAUDE.md'), '# Claude\nRead @./AGENTS.md', 'utf8');
    fs.mkdirSync(path.join(rootB, 'docs'), { recursive: true });
    fs.writeFileSync(path.join(rootB, 'docs', 'guide.md'), '# Guide', 'utf8');

    const folders = [
      { name: 'rootA', fsPath: rootA, toUri: (p: string) => `file://${p}` },
      { name: 'rootB', fsPath: rootB, toUri: (p: string) => `file://${p}` },
    ];

    const discovered = await scanWorkspaceFolders(folders);
    expect(discovered).toHaveLength(3);

    const cache = new DocumentParseCache<RenderedMarkdown>(10);
    const agentsFile = discovered.find((f) => f.fileName === 'AGENTS.md')!;

    const doc1 = await loadWorkspaceDocument({
      targetFsPath: agentsFile.fsPath,
      workspaceRoots: folders,
      toWebviewUri: (p) => `vscode-webview-resource://${p}`,
      cache,
      allDiscoveredFiles: discovered,
    });

    expect(doc1.agentMetadata?.referencedFiles[0]?.existsInWorkspace).toBe(true);
    expect(cache.size).toBe(1);

    // Second load hits cache
    const doc2 = await loadWorkspaceDocument({
      targetFsPath: agentsFile.fsPath,
      workspaceRoots: folders,
      toWebviewUri: (p) => `vscode-webview-resource://${p}`,
      cache,
      allDiscoveredFiles: discovered,
    });
    expect(doc2.html).toBe(doc1.html);

    // Invalidate on change
    cache.invalidate(doc1.uri);
    expect(cache.size).toBe(0);
  });

  it('enforces the 2 MB large-file guard without crashing', async () => {
    const root = createTempDir('ai-doc-large-');
    const bigFile = path.join(root, 'BIG.md');
    const chunk = 'A'.repeat(1024);
    const fd = fs.openSync(bigFile, 'w');
    try {
      for (let i = 0; i < 2100; i++) {
        fs.writeSync(fd, chunk);
      }
    } finally {
      fs.closeSync(fd);
    }

    const doc = await loadWorkspaceDocument({
      targetFsPath: bigFile,
      workspaceRoots: [{ name: 'big', fsPath: root, toUri: (p) => `file://${p}` }],
      toWebviewUri: (p) => p,
    });

    expect(doc.isLargeFile).toBe(true);
    expect(doc.html).toContain('exceeds the 2 MB preview limit');
  });
});
