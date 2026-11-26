import fs from 'node:fs';
import readline from 'node:readline';
import type { DiscoveredFile } from '../../discovery/scanner';
import type { SearchMatchDto } from '../../shared/ipc';
import { validateWorkspacePath } from './pathGuard';

export const MAX_SEARCH_FILE_BYTES = 2 * 1024 * 1024;
export const MAX_SEARCH_RESULTS = 200;

export interface SearchOptions {
  query: string;
  files: readonly Pick<DiscoveredFile, 'uri' | 'fsPath' | 'fileName' | 'relativePath' | 'sizeBytes'>[];
  workspaceRoots: readonly string[];
  signal?: AbortSignal;
  maxFileBytes?: number;
  maxResults?: number;
}

export async function searchWorkspaceFiles(
  options: SearchOptions
): Promise<SearchMatchDto[]> {
  const needle = options.query.trim().toLowerCase();
  if (!needle) {
    return [];
  }

  const maxFileBytes = options.maxFileBytes ?? MAX_SEARCH_FILE_BYTES;
  const maxResults = options.maxResults ?? MAX_SEARCH_RESULTS;
  const matches: SearchMatchDto[] = [];

  for (const file of options.files) {
    if (options.signal?.aborted || matches.length >= maxResults) {
      break;
    }

    if (file.sizeBytes > maxFileBytes) {
      continue;
    }

    let canonicalPath: string;
    try {
      canonicalPath = validateWorkspacePath(file.fsPath, options.workspaceRoots, {
        requireExists: true,
      }).canonicalPath;
    } catch {
      continue;
    }

    const stream = fs.createReadStream(canonicalPath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

    let lineNum = 0;
    try {
      for await (const line of rl) {
        lineNum += 1;
        if (options.signal?.aborted || matches.length >= maxResults) {
          break;
        }
        if (line.toLowerCase().includes(needle)) {
          matches.push({
            uri: file.uri,
            fileName: file.fileName,
            relativePath: file.relativePath,
            line: lineNum,
            snippet: line.trim().slice(0, 180),
          });
        }
      }
    } finally {
      rl.close();
      stream.destroy();
    }
  }

  return matches;
}
