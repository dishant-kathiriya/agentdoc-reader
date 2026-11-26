import { describe, expect, it } from 'vitest';
import { classifyDocument } from '../../src/core/agent-formats/registry';

describe('agent format and document registry', () => {
  it('classifies AI agent instruction files accurately', () => {
    expect(classifyDocument('AGENTS.md')?.formatId).toBe('agents-md');
    expect(classifyDocument('packages/api/AGENTS.md')?.formatId).toBe('agents-md');
    expect(classifyDocument('packages/api/AGENTS.override.md')?.formatId).toBe('agents-override-md');
    expect(classifyDocument('CLAUDE.md')?.formatId).toBe('claude-md');
    expect(classifyDocument('.claude/CLAUDE.md')?.formatId).toBe('claude-md');
    expect(classifyDocument('GEMINI.md')?.formatId).toBe('gemini-md');
    expect(classifyDocument('.cursorrules')?.formatId).toBe('cursor-rules-legacy');
    expect(classifyDocument('.cursor/rules/ts.mdc')?.formatId).toBe('cursor-mdc');
    expect(classifyDocument('.github/copilot-instructions.md')?.formatId).toBe('copilot-repo');
    expect(classifyDocument('.github/instructions/api.instructions.md')?.formatId).toBe('copilot-path');
    expect(classifyDocument('.windsurfrules')?.formatId).toBe('windsurf-rules');
    expect(classifyDocument('.clinerules/security.md')?.formatId).toBe('cline-rules');
    expect(classifyDocument('.kiro/steering/arch.md')?.formatId).toBe('kiro-steering');
    expect(classifyDocument('.continue/rules/style.md')?.formatId).toBe('continue-rules');
  });

  it('classifies project documentation vs general markdown', () => {
    expect(classifyDocument('README.md')?.category).toBe('project-doc');
    expect(classifyDocument('CONTRIBUTING.md')?.category).toBe('project-doc');
    expect(classifyDocument('docs/architecture.md')?.category).toBe('project-doc');
    expect(classifyDocument('notes/scratch.md')?.category).toBe('markdown');
    expect(classifyDocument('src/index.ts')).toBeNull();
  });
});
