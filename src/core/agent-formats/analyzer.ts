import path from 'node:path';
import type { AgentMetadataDto, DiscoveredFileDto } from '../../shared/ipc';
import { validateAgentFrontmatter } from '../validation/agentSchemas';

function stripFencedCodeBlocks(source: string): string {
  return source.replace(/```[\s\S]*?```/g, '');
}

export function extractAtImports(source: string): string[] {
  const cleaned = stripFencedCodeBlocks(source);
  const imports = new Set<string>();
  const lines = cleaned.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    // Match standalone @path/to/file or inline @./file.md references (not email addresses)
    const regex = /(?:^|\s)@([.\w/-]+\.[A-Za-z0-9]+)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(trimmed)) !== null) {
      const target = match[1];
      if (target) {
        imports.add(target);
      }
    }
  }

  return [...imports];
}

export function extractRelativeLinks(source: string): string[] {
  const cleaned = stripFencedCodeBlocks(source);
  const refs = new Set<string>();
  const regex = /\[[^\]]+\]\(([^)]+)\)/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(cleaned)) !== null) {
    const raw = match[1]?.trim();
    if (!raw || /^(?:https?:|mailto:|#|javascript:|data:)/i.test(raw)) {
      continue;
    }
    const cleanPath = raw.split('#')[0]?.split('?')[0];
    if (cleanPath && /\.(?:md|markdown|mdc|txt)$/i.test(cleanPath)) {
      refs.add(cleanPath);
    }
  }

  return [...refs];
}

function resolveRelativeToPosix(baseRelPath: string, refPath: string): string {
  const baseDir = path.posix.dirname(baseRelPath.replace(/\\/g, '/'));
  const normalizedRef = refPath.replace(/\\/g, '/').replace(/^\/+/, '');
  return path.posix.normalize(
    baseDir === '.' ? normalizedRef : path.posix.join(baseDir, normalizedRef)
  );
}

function findAgentsHierarchy(
  relativePath: string,
  formatId: string,
  allFiles: readonly Pick<DiscoveredFileDto, 'uri' | 'relativePath' | 'formatId'>[]
): AgentMetadataDto['relatedFiles'] {
  if (formatId !== 'agents-md' && formatId !== 'agents-override-md') {
    return [];
  }

  const currentPosix = relativePath.replace(/\\/g, '/');
  const currentDir = path.posix.dirname(currentPosix);
  const related: AgentMetadataDto['relatedFiles'] = [];

  for (const file of allFiles) {
    const filePosix = file.relativePath.replace(/\\/g, '/');
    if (filePosix === currentPosix) {
      continue;
    }
    if (file.formatId !== 'agents-md' && file.formatId !== 'agents-override-md') {
      continue;
    }

    const fileDir = path.posix.dirname(filePosix);
    if (fileDir === currentDir) {
      related.push({
        relativePath: file.relativePath,
        uri: file.uri,
        relationship:
          file.formatId === 'agents-override-md' ? 'Sibling override' : 'Sibling AGENTS.md',
        verification: 'inferred',
      });
    } else if (
      currentDir !== '.' &&
      (fileDir === '.' || currentDir.startsWith(`${fileDir}/`))
    ) {
      related.push({
        relativePath: file.relativePath,
        uri: file.uri,
        relationship: 'Parent directory',
        verification: 'inferred',
      });
    } else if (
      fileDir !== '.' &&
      (currentDir === '.' || fileDir.startsWith(`${currentDir}/`))
    ) {
      related.push({
        relativePath: file.relativePath,
        uri: file.uri,
        relationship: 'Child directory',
        verification: 'inferred',
      });
    }
  }

  return related;
}

export function analyzeAgentInstruction(
  formatId: string,
  relativePath: string,
  rawSource: string,
  frontmatterData: Record<string, unknown>,
  allFiles: readonly Pick<DiscoveredFileDto, 'uri' | 'relativePath' | 'formatId'>[]
): AgentMetadataDto {
  let scopeLabel = 'Workspace / Directory';
  let scopeVerification: 'verified' | 'inferred' = 'inferred';

  switch (formatId) {
    case 'copilot-repo':
      scopeLabel = 'Repository-wide';
      scopeVerification = 'verified';
      break;
    case 'copilot-path': {
      const applyTo = frontmatterData.applyTo;
      if (applyTo) {
        scopeLabel = `Path-specific: ${Array.isArray(applyTo) ? applyTo.join(', ') : String(applyTo)}`;
        scopeVerification = 'verified';
      } else {
        scopeLabel = 'Path-specific (applyTo missing)';
        scopeVerification = 'verified';
      }
      break;
    }
    case 'cursor-mdc': {
      if (frontmatterData.alwaysApply === true) {
        scopeLabel = 'Always applied';
        scopeVerification = 'verified';
      } else if (frontmatterData.globs) {
        const globs = frontmatterData.globs;
        scopeLabel = `Globs: ${Array.isArray(globs) ? globs.join(', ') : String(globs)}`;
        scopeVerification = 'verified';
      } else if (frontmatterData.description) {
        scopeLabel = 'Agent-requested (by description)';
        scopeVerification = 'verified';
      } else {
        scopeLabel = 'Manual / Unscoped';
        scopeVerification = 'verified';
      }
      break;
    }
    case 'kiro-steering': {
      const inclusion = frontmatterData.inclusion;
      if (inclusion === 'fileMatch' && frontmatterData.fileMatchPattern) {
        scopeLabel = `fileMatch: ${String(frontmatterData.fileMatchPattern)}`;
        scopeVerification = 'verified';
      } else if (typeof inclusion === 'string') {
        scopeLabel = `Inclusion: ${inclusion}`;
        scopeVerification = 'verified';
      }
      break;
    }
    case 'agents-override-md':
      scopeLabel = 'Directory override (sibling AGENTS.md)';
      scopeVerification = 'inferred';
      break;
    case 'agents-md': {
      const dir = path.posix.dirname(relativePath.replace(/\\/g, '/'));
      scopeLabel = dir === '.' ? 'Workspace root directory' : `Subtree: ${dir}/`;
      scopeVerification = 'inferred';
      break;
    }
    case 'claude-md':
    case 'gemini-md': {
      const dir = path.posix.dirname(relativePath.replace(/\\/g, '/'));
      scopeLabel = dir === '.' ? 'Project-level root' : `Directory: ${dir}/`;
      scopeVerification = 'inferred';
      break;
    }
  }

  const rawRefs = new Set<string>([
    ...(formatId === 'claude-md' || formatId === 'gemini-md'
      ? extractAtImports(rawSource)
      : []),
    ...extractRelativeLinks(rawSource),
  ]);

  const referencedFiles: AgentMetadataDto['referencedFiles'] = [];
  for (const ref of rawRefs) {
    const resolvedPosix = resolveRelativeToPosix(relativePath, ref);
    const match = allFiles.find(
      (f) =>
        f.relativePath.replace(/\\/g, '/') === resolvedPosix ||
        f.relativePath.replace(/\\/g, '/') === ref.replace(/^\.\//, '')
    );
    referencedFiles.push({
      rawRef: ref,
      resolvedPath: resolvedPosix,
      uri: match?.uri,
      existsInWorkspace: Boolean(match),
    });
  }

  return {
    scopeLabel,
    scopeVerification,
    validationWarnings: validateAgentFrontmatter(formatId, frontmatterData),
    referencedFiles,
    relatedFiles: findAgentsHierarchy(relativePath, formatId, allFiles),
  };
}
