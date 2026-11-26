import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { scanWorkspaceFolders } from '../../src/discovery/scanner';

const tempDirs: string[] = [];

function createFixtureWorkspace(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-doc-scan-'));
  tempDirs.push(root);

  const files: Record<string, string> = {
    'README.md': '# Root',
    'AGENTS.md': '# Agents',
    'packages/web/AGENTS.md': '# Nested Agents',
    'packages/web/AGENTS.override.md': '# Override',
    '.cursor/rules/react.mdc': '---\ndescription: React\n---\nUse hooks.',
    '.github/copilot-instructions.md': 'Copilot',
    '.kiro/steering/rules.md': 'Kiro',
    'docs/guide.md': '# Guide',
    'node_modules/pkg/README.md': '# Ignored',
    '.git/README.md': '# Ignored',
    'dist/README.md': '# Ignored',
    '.vscode/notes.md': '# Ignored hidden dir',
    'src/app.ts': 'export const x = 1;',
  };

  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }

  return root;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('scanWorkspaceFolders', () => {
  it('discovers supported docs and targeted hidden folders while excluding ignored dirs', async () => {
    const root = createFixtureWorkspace();
    const discovered = await scanWorkspaceFolders([
      { name: 'fixture', fsPath: root, toUri: (p) => `file://${p}` },
    ]);

    const relPaths = discovered.map((d) => d.relativePath);
    expect(relPaths).toContain('README.md');
    expect(relPaths).toContain('AGENTS.md');
    expect(relPaths).toContain('packages/web/AGENTS.md');
    expect(relPaths).toContain('packages/web/AGENTS.override.md');
    expect(relPaths).toContain('.cursor/rules/react.mdc');
    expect(relPaths).toContain('.github/copilot-instructions.md');
    expect(relPaths).toContain('.kiro/steering/rules.md');
    expect(relPaths).toContain('docs/guide.md');

    expect(relPaths).not.toContain('node_modules/pkg/README.md');
    expect(relPaths).not.toContain('.git/README.md');
    expect(relPaths).not.toContain('dist/README.md');
    expect(relPaths).not.toContain('.vscode/notes.md');
    expect(relPaths).not.toContain('src/app.ts');
  });

  it('deduplicates overlapping workspace roots and respects custom excludePatterns', async () => {
    const root = createFixtureWorkspace();
    const nested = path.join(root, 'packages', 'web');

    const discovered = await scanWorkspaceFolders(
      [
        { name: 'root', fsPath: root, toUri: (p) => `file://${p}` },
        { name: 'web', fsPath: nested, toUri: (p) => `file://${p}` },
      ],
      ['docs/**']
    );

    const agentMatches = discovered.filter((d) => d.fsPath.endsWith(path.join('packages', 'web', 'AGENTS.md')));
    expect(agentMatches).toHaveLength(1);
    expect(discovered.some((d) => d.relativePath === 'docs/guide.md')).toBe(false);
  });
});
