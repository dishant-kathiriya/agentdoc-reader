import fs from 'node:fs';
import path from 'node:path';
import { classifyDocument, type DocumentCategory } from '../core/agent-formats/registry';
import {
  normalizeForComparison,
  validateWorkspacePath,
} from '../core/file-system/pathGuard';

export interface DiscoveredFile {
  uri: string;
  fsPath: string;
  relativePath: string;
  workspaceName: string;
  fileName: string;
  category: DocumentCategory;
  formatId: string;
  formatLabel: string;
  sizeBytes: number;
  mtimeMs: number;
}

export interface ScanWorkspaceFolder {
  name: string;
  fsPath: string;
  toUri: (fsPath: string) => string;
}

export const DEFAULT_EXCLUDED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'out',
  '.next',
  '.turbo',
  'coverage',
  '.venv',
  'venv',
]);

export const ALLOWED_HIDDEN_DIRS = new Set([
  '.cursor',
  '.github',
  '.clinerules',
  '.kiro',
  '.continue',
  '.claude',
  '.gemini',
  '.windsurf',
]);

function matchesExcludePattern(relativePosixPath: string, patterns: readonly string[]): boolean {
  for (const raw of patterns) {
    const cleaned = raw.replace(/\\/g, '/').replace(/^\*\*\//, '').replace(/\/\*\*$/, '');
    if (!cleaned) {
      continue;
    }
    if (
      relativePosixPath === cleaned ||
      relativePosixPath.startsWith(`${cleaned}/`) ||
      relativePosixPath.includes(`/${cleaned}/`) ||
      relativePosixPath.endsWith(`/${cleaned}`)
    ) {
      return true;
    }
  }
  return false;
}

function shouldDescendDirectory(
  dirName: string,
  relativePosixPath: string,
  excludePatterns: readonly string[]
): boolean {
  if (DEFAULT_EXCLUDED_DIRS.has(dirName)) {
    return false;
  }
  if (dirName.startsWith('.') && !ALLOWED_HIDDEN_DIRS.has(dirName)) {
    return false;
  }
  if (matchesExcludePattern(relativePosixPath, excludePatterns)) {
    return false;
  }
  return true;
}

export async function scanWorkspaceFolders(
  folders: readonly ScanWorkspaceFolder[],
  excludePatterns: readonly string[] = []
): Promise<DiscoveredFile[]> {
  const workspaceRoots = folders.map((f) => f.fsPath);
  const seenCanonical = new Set<string>();
  const results: DiscoveredFile[] = [];

  async function walk(folder: ScanWorkspaceFolder, currentDir: string): Promise<void> {
    let entries: fs.Dirent[];
    try {
      entries = await fs.promises.readdir(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      const relPosix = path.relative(folder.fsPath, fullPath).replace(/\\/g, '/');

      if (entry.isDirectory()) {
        if (!shouldDescendDirectory(entry.name, relPosix, excludePatterns)) {
          continue;
        }
        await walk(folder, fullPath);
        continue;
      }

      if (!entry.isFile() && !entry.isSymbolicLink()) {
        continue;
      }

      if (matchesExcludePattern(relPosix, excludePatterns)) {
        continue;
      }

      const classification = classifyDocument(relPosix);
      if (!classification) {
        continue;
      }

      try {
        const validated = validateWorkspacePath(fullPath, workspaceRoots, {
          requireExists: true,
        });
        const dedupeKey = normalizeForComparison(validated.canonicalPath);
        if (seenCanonical.has(dedupeKey)) {
          continue;
        }

        const stat = await fs.promises.stat(validated.canonicalPath);
        if (!stat.isFile()) {
          continue;
        }

        seenCanonical.add(dedupeKey);
        results.push({
          uri: folder.toUri(validated.canonicalPath),
          fsPath: validated.canonicalPath,
          relativePath: relPosix,
          workspaceName: folder.name,
          fileName: entry.name,
          category: classification.category,
          formatId: classification.formatId,
          formatLabel: classification.formatLabel,
          sizeBytes: stat.size,
          mtimeMs: stat.mtimeMs,
        });
      } catch {
        // Skip files that escape workspace boundaries via symlink or disappear mid-scan
        continue;
      }
    }
  }

  for (const folder of folders) {
    await walk(folder, folder.fsPath);
  }

  results.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  return results;
}
