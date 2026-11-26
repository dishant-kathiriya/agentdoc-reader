import { describe, expect, it } from 'vitest';
import {
  analyzeAgentInstruction,
  extractAtImports,
} from '../../src/core/agent-formats/analyzer';

describe('agent instruction analyzer', () => {
  it('extracts @imports while ignoring code blocks and email addresses', () => {
    const src = [
      'Read @./docs/style.md and @AGENTS.md.',
      'Contact team@example.com for access.',
      '```md',
      '@ignored/in-code.md',
      '```',
    ].join('\n');

    expect(extractAtImports(src)).toEqual(['./docs/style.md', 'AGENTS.md']);
  });

  it('validates Cursor MDC frontmatter and marks scope as verified', () => {
    const valid = analyzeAgentInstruction(
      'cursor-mdc',
      '.cursor/rules/ts.mdc',
      'Use strict mode.',
      { description: 'TS rules', globs: ['**/*.ts'], alwaysApply: false },
      []
    );
    expect(valid.scopeVerification).toBe('verified');
    expect(valid.scopeLabel).toContain('**/*.ts');
    expect(valid.validationWarnings).toHaveLength(0);

    const invalid = analyzeAgentInstruction(
      'cursor-mdc',
      '.cursor/rules/bad.mdc',
      'Body',
      { alwaysApply: 'yes' },
      []
    );
    expect(invalid.validationWarnings.length).toBeGreaterThan(0);
  });

  it('identifies inferred directory hierarchy for nested AGENTS.md and override', () => {
    const allFiles = [
      { uri: 'file:///AGENTS.md', relativePath: 'AGENTS.md', formatId: 'agents-md' },
      {
        uri: 'file:///packages/api/AGENTS.md',
        relativePath: 'packages/api/AGENTS.md',
        formatId: 'agents-md',
      },
      {
        uri: 'file:///packages/api/AGENTS.override.md',
        relativePath: 'packages/api/AGENTS.override.md',
        formatId: 'agents-override-md',
      },
    ];

    const meta = analyzeAgentInstruction(
      'agents-md',
      'packages/api/AGENTS.md',
      '# API Agents',
      {},
      allFiles
    );

    expect(meta.scopeVerification).toBe('inferred');
    expect(meta.relatedFiles).toHaveLength(2);
    expect(meta.relatedFiles.every((r) => r.verification === 'inferred')).toBe(true);
  });

  it('distinguishes verified repository-wide vs path-specific Copilot instructions', () => {
    const repo = analyzeAgentInstruction(
      'copilot-repo',
      '.github/copilot-instructions.md',
      'Follow rules',
      {},
      []
    );
    expect(repo.scopeVerification).toBe('verified');
    expect(repo.scopeLabel).toBe('Repository-wide');

    const pathSpec = analyzeAgentInstruction(
      'copilot-path',
      '.github/instructions/api.instructions.md',
      'API rules',
      { applyTo: 'src/api/**' },
      []
    );
    expect(pathSpec.scopeVerification).toBe('verified');
    expect(pathSpec.scopeLabel).toContain('src/api/**');
  });
});
