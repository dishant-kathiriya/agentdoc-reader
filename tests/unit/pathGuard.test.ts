import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  FileNotFoundInWorkspaceError,
  WorkspaceBoundaryError,
  isPathInsideRoot,
  normalizeForComparison,
  validateWorkspacePath,
} from '../../src/core/file-system/pathGuard';

const tempDirs: string[] = [];

function createTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-doc-guard-'));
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

describe('pathGuard', () => {
  it('normalizes Windows drive-letter casing', () => {
    const a = normalizeForComparison('E:\\Repo\\Docs\\README.md', 'win32');
    const b = normalizeForComparison('e:\\repo\\docs\\readme.md', 'win32');
    expect(a).toBe(b);
    expect(isPathInsideRoot('E:\\Repo\\Docs\\README.md', 'e:\\repo', 'win32')).toBe(true);
  });

  it('rejects null bytes and paths outside workspace roots', () => {
    const root = createTempDir();
    expect(() => validateWorkspacePath('foo\0bar', [root])).toThrow(WorkspaceBoundaryError);
    expect(() =>
      validateWorkspacePath(path.join(root, '..', '..', 'etc', 'passwd'), [root])
    ).toThrow(WorkspaceBoundaryError);
  });

  it('handles missing target files safely inside workspace', () => {
    const root = createTempDir();
    const missing = path.join(root, 'docs', 'nonexistent.md');

    const ok = validateWorkspacePath(missing, [root]);
    expect(ok.exists).toBe(false);

    expect(() =>
      validateWorkspacePath(missing, [root], { requireExists: true })
    ).toThrow(FileNotFoundInWorkspaceError);
  });

  it('blocks symlink escapes via nearest existing ancestor directory', () => {
    const root = createTempDir();
    const outside = createTempDir();
    const escapedPath = path.join(root, 'linked-dir', 'nested', 'secret.md');

    const mockRealpath = (p: string): string => {
      if (path.resolve(p) === path.resolve(root)) {
        return root;
      }
      if (path.resolve(p) === path.resolve(path.join(root, 'linked-dir'))) {
        return outside;
      }
      return p;
    };

    // Create linked-dir as a real directory so existsSync stops there and calls mockRealpath
    fs.mkdirSync(path.join(root, 'linked-dir'));

    expect(() =>
      validateWorkspacePath(escapedPath, [root], { realpathSync: mockRealpath })
    ).toThrow(WorkspaceBoundaryError);
  });
});
