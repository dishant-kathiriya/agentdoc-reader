import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  loadWorkspaceDocument,
  resolveWorkspaceImagesInHtml,
} from '../../src/core/file-system/documentLoader';
import { WorkspaceBoundaryError } from '../../src/core/file-system/pathGuard';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-doc-loader-'));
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

describe('documentLoader and relative image resolution', () => {
  it('resolves workspace-local images and blocks out-of-workspace or missing images', () => {
    const root = createTempDir();
    const docDir = path.join(root, 'docs');
    fs.mkdirSync(path.join(docDir, 'img'), { recursive: true });
    fs.writeFileSync(path.join(docDir, 'img', 'diagram.png'), 'png', 'utf8');

    const html = [
      '<img src="./img/diagram.png" alt="ok">',
      '<img src="./img/missing.png" alt="missing">',
      '<img src="../../outside.png" alt="escape">',
    ].join('');

    const resolved = resolveWorkspaceImagesInHtml(
      html,
      docDir,
      [root],
      (p) => `vscode-webview-resource://host/${path.basename(p)}`
    );

    expect(resolved).toContain('src="vscode-webview-resource://host/diagram.png"');
    expect(resolved).toContain('class="missing-image"');
    expect(resolved).not.toContain('outside.png" alt="escape"');
  });

  it('loads workspace document and rejects outside workspace paths', async () => {
    const root = createTempDir();
    const readme = path.join(root, 'README.md');
    fs.writeFileSync(readme, '# Hello\n\nWorld', 'utf8');

    const doc = await loadWorkspaceDocument({
      targetFsPath: readme,
      workspaceRoots: [{ name: 'test', fsPath: root, toUri: (p) => `file://${p}` }],
      toWebviewUri: (p) => `vscode-webview-resource://${p}`,
    });

    expect(doc.fileName).toBe('README.md');
    expect(doc.category).toBe('project-doc');
    expect(doc.lineCount).toBe(3);
    expect(doc.html).toContain('<h1 id="hello">Hello</h1>');

    await expect(
      loadWorkspaceDocument({
        targetFsPath: path.join(root, '..', 'outside.md'),
        workspaceRoots: [{ name: 'test', fsPath: root, toUri: (p) => `file://${p}` }],
        toWebviewUri: (p) => p,
      })
    ).rejects.toThrow(WorkspaceBoundaryError);
  });
});
