export type DocumentCategory = 'project-doc' | 'agent-instruction' | 'markdown';

export interface FormatDefinition {
  id: string;
  label: string;
  category: DocumentCategory;
  match: (relativePosixPath: string) => boolean;
}

function toPosix(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\/+/, '');
}

function basename(posixPath: string): string {
  const idx = posixPath.lastIndexOf('/');
  return idx === -1 ? posixPath : posixPath.slice(idx + 1);
}

export const BUILTIN_FORMATS: readonly FormatDefinition[] = [
  // AI Agent Instruction Formats (checked before general markdown)
  {
    id: 'agents-override-md',
    label: 'AGENTS.override.md',
    category: 'agent-instruction',
    match: (p) => basename(p) === 'AGENTS.override.md',
  },
  {
    id: 'agents-md',
    label: 'AGENTS.md',
    category: 'agent-instruction',
    match: (p) => basename(p) === 'AGENTS.md',
  },
  {
    id: 'claude-md',
    label: 'CLAUDE.md',
    category: 'agent-instruction',
    match: (p) => basename(p) === 'CLAUDE.md',
  },
  {
    id: 'gemini-md',
    label: 'GEMINI.md',
    category: 'agent-instruction',
    match: (p) => basename(p) === 'GEMINI.md',
  },
  {
    id: 'cursor-rules-legacy',
    label: 'Cursor Rules (Legacy)',
    category: 'agent-instruction',
    match: (p) => p === '.cursorrules' || p.endsWith('/.cursorrules'),
  },
  {
    id: 'cursor-mdc',
    label: 'Cursor MDC Rule',
    category: 'agent-instruction',
    match: (p) => /(?:^|\/)\.cursor\/rules\/.*\.mdc$/i.test(p),
  },
  {
    id: 'copilot-repo',
    label: 'GitHub Copilot (Repo)',
    category: 'agent-instruction',
    match: (p) => /(?:^|\/)\.github\/copilot-instructions\.md$/i.test(p),
  },
  {
    id: 'copilot-path',
    label: 'GitHub Copilot (Path)',
    category: 'agent-instruction',
    match: (p) => /(?:^|\/)\.github\/instructions\/.*\.instructions\.md$/i.test(p),
  },
  {
    id: 'windsurf-rules',
    label: 'Windsurf Rules',
    category: 'agent-instruction',
    match: (p) =>
      p === '.windsurfrules' ||
      p.endsWith('/.windsurfrules') ||
      /(?:^|\/)\.windsurf\/rules\/.*\.md$/i.test(p),
  },
  {
    id: 'cline-rules',
    label: 'Cline Rules',
    category: 'agent-instruction',
    match: (p) =>
      p === '.clinerules' ||
      p.endsWith('/.clinerules') ||
      /(?:^|\/)\.clinerules\/.*\.md$/i.test(p),
  },
  {
    id: 'kiro-steering',
    label: 'Kiro Steering',
    category: 'agent-instruction',
    match: (p) => /(?:^|\/)\.kiro\/steering\/.*\.md$/i.test(p),
  },
  {
    id: 'continue-rules',
    label: 'Continue Rules',
    category: 'agent-instruction',
    match: (p) => /(?:^|\/)\.continue\/rules\/.*\.md$/i.test(p),
  },

  // Project Documentation
  {
    id: 'readme',
    label: 'README',
    category: 'project-doc',
    match: (p) => /^readme\.md$/i.test(basename(p)),
  },
  {
    id: 'contributing',
    label: 'CONTRIBUTING',
    category: 'project-doc',
    match: (p) => /^contributing\.md$/i.test(basename(p)),
  },
  {
    id: 'changelog',
    label: 'CHANGELOG',
    category: 'project-doc',
    match: (p) => /^changelog\.md$/i.test(basename(p)),
  },
  {
    id: 'security-doc',
    label: 'SECURITY',
    category: 'project-doc',
    match: (p) => /^security\.md$/i.test(basename(p)),
  },
  {
    id: 'license-doc',
    label: 'LICENSE',
    category: 'project-doc',
    match: (p) => /^license\.md$/i.test(basename(p)),
  },
  {
    id: 'docs-markdown',
    label: 'Project Docs',
    category: 'project-doc',
    match: (p) => /(?:^|\/)docs\/.*\.(?:md|markdown)$/i.test(p),
  },

  // General Markdown Fallback
  {
    id: 'general-markdown',
    label: 'Markdown',
    category: 'markdown',
    match: (p) => /\.(?:md|markdown)$/i.test(p),
  },
];

export interface ClassificationResult {
  formatId: string;
  formatLabel: string;
  category: DocumentCategory;
}

export function classifyDocument(
  relativePath: string,
  customFormats: readonly FormatDefinition[] = []
): ClassificationResult | null {
  const posix = toPosix(relativePath);

  for (const format of [...customFormats, ...BUILTIN_FORMATS]) {
    if (format.match(posix)) {
      return {
        formatId: format.id,
        formatLabel: format.label,
        category: format.category,
      };
    }
  }

  return null;
}
