import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { searchWorkspaceFiles } from '../../src/core/file-system/contentSearch';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-doc-search-'));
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

describe('bounded on-demand full-text search', () => {
  it('finds matching lines and enforces file-size cap and workspace boundaries', async () => {
    const root = createTempDir();
    const docA = path.join(root, 'README.md');
    const docLarge = path.join(root, 'HUGE.md');
    const outside = path.join(root, '..', 'outside-search.md');

    fs.writeFileSync(docA, 'Line one\nSearchTarget here\nLine three', 'utf8');
    fs.writeFileSync(docLarge, 'SearchTarget '.repeat(50), 'utf8');
    fs.writeFileSync(outside, 'SearchTarget outside', 'utf8');

    const matches = await searchWorkspaceFiles({
      query: 'searchtarget',
      workspaceRoots: [root],
      maxFileBytes: 100, // docLarge exceeds 100 bytes
      files: [
        {
          uri: 'file:///README.md',
          fsPath: docA,
          fileName: 'README.md',
          relativePath: 'README.md',
          sizeBytes: fs.statSync(docA).size,
        },
        {
          uri: 'file:///HUGE.md',
          fsPath: docLarge,
          fileName: 'HUGE.md',
          relativePath: 'HUGE.md',
          sizeBytes: fs.statSync(docLarge).size,
        },
        {
          uri: 'file:///outside.md',
          fsPath: outside,
          fileName: 'outside.md',
          relativePath: '../outside.md',
          sizeBytes: 20,
        },
      ],
    });

    expect(matches).toHaveLength(1);
    expect(matches[0]?.fileName).toBe('README.md');
    expect(matches[0]?.line).toBe(2);
  });

  it('respects AbortSignal cancellation', async () => {
    const root = createTempDir();
    const docA = path.join(root, 'README.md');
    fs.writeFileSync(docA, 'SearchTarget', 'utf8');

    const controller = new AbortController();
    controller.abort();

    const matches = await searchWorkspaceFiles({
      query: 'SearchTarget',
      workspaceRoots: [root],
      signal: controller.signal,
      files: [
        {
          uri: 'file:///README.md',
          fsPath: docA,
          fileName: 'README.md',
          relativePath: 'README.md',
          sizeBytes: 12,
        },
      ],
    });

    expect(matches).toHaveLength(0);
  });
});
