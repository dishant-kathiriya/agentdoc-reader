import fs from 'node:fs';
import path from 'node:path';

export class WorkspaceBoundaryError extends Error {
  constructor(
    message: string,
    public readonly targetPath: string
  ) {
    super(message);
    this.name = 'WorkspaceBoundaryError';
  }
}

export class FileNotFoundInWorkspaceError extends Error {
  constructor(
    message: string,
    public readonly targetPath: string
  ) {
    super(message);
    this.name = 'FileNotFoundInWorkspaceError';
  }
}

export interface ValidatedPath {
  canonicalPath: string;
  workspaceRoot: string;
  exists: boolean;
}

export function normalizeForComparison(
  inputPath: string,
  platform: NodeJS.Platform = process.platform
): string {
  const normalized = path.normalize(inputPath);
  if (platform === 'win32') {
    // Normalize Windows drive letter casing and path casing for safe relative comparisons
    return normalized.replace(/^([a-zA-Z]):/, (_, drive: string) => `${drive.toLowerCase()}:`).toLowerCase();
  }
  return normalized;
}

function resolveWithNearestAncestorRealpath(
  targetPath: string,
  realpathSyncFn: (p: string) => string = fs.realpathSync
): { canonicalPath: string; exists: boolean } {
  const resolved = path.resolve(targetPath);
  if (fs.existsSync(resolved)) {
    return { canonicalPath: realpathSyncFn(resolved), exists: true };
  }

  // Walk up to the nearest existing ancestor directory to defeat symlink escapes
  // even when the target file itself does not exist yet.
  const trailingSegments: string[] = [];
  let current = resolved;

  while (!fs.existsSync(current)) {
    const parent = path.dirname(current);
    if (parent === current) {
      return { canonicalPath: resolved, exists: false };
    }
    trailingSegments.unshift(path.basename(current));
    current = parent;
  }

  const realAncestor = realpathSyncFn(current);
  return {
    canonicalPath: path.join(realAncestor, ...trailingSegments),
    exists: false,
  };
}

export function isPathInsideRoot(
  candidatePath: string,
  rootPath: string,
  platform: NodeJS.Platform = process.platform
): boolean {
  const normCandidate = normalizeForComparison(candidatePath, platform);
  const normRoot = normalizeForComparison(rootPath, platform);
  const rel = path.relative(normRoot, normCandidate);

  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

export function validateWorkspacePath(
  targetPath: string,
  workspaceRoots: readonly string[],
  options?: {
    requireExists?: boolean;
    platform?: NodeJS.Platform;
    realpathSync?: (p: string) => string;
  }
): ValidatedPath {
  if (!targetPath || targetPath.includes('\0')) {
    throw new WorkspaceBoundaryError('Invalid path: empty or contains null byte.', targetPath);
  }

  if (workspaceRoots.length === 0) {
    throw new WorkspaceBoundaryError('No workspace roots are currently open.', targetPath);
  }

  const platform = options?.platform ?? process.platform;
  const realpathFn = options?.realpathSync ?? fs.realpathSync;
  const { canonicalPath, exists } = resolveWithNearestAncestorRealpath(targetPath, realpathFn);

  for (const root of workspaceRoots) {
    const { canonicalPath: canonicalRoot } = resolveWithNearestAncestorRealpath(root, realpathFn);
    if (isPathInsideRoot(canonicalPath, canonicalRoot, platform)) {
      if (options?.requireExists && !exists) {
        throw new FileNotFoundInWorkspaceError(
          `File does not exist inside workspace: ${targetPath}`,
          canonicalPath
        );
      }
      return {
        canonicalPath,
        workspaceRoot: canonicalRoot,
        exists,
      };
    }
  }

  throw new WorkspaceBoundaryError(
    `Access denied: path is outside permitted workspace boundaries.`,
    targetPath
  );
}
