import { describe, expect, it } from 'vitest';
import { parseFrontmatter } from '../../src/core/parser/frontmatter';

describe('parseFrontmatter', () => {
  it('parses valid YAML frontmatter and preserves unknown fields', () => {
    const src = [
      '---',
      'description: TypeScript rules',
      'alwaysApply: true',
      'customUnknownField: keep-me',
      '---',
      '# Heading',
    ].join('\n');

    const result = parseFrontmatter(src);
    expect(result.hasFrontmatter).toBe(true);
    expect(result.warnings).toHaveLength(0);
    expect(result.data).toEqual({
      description: 'TypeScript rules',
      alwaysApply: true,
      customUnknownField: 'keep-me',
    });
    expect(result.body).toBe('# Heading');
  });

  it('returns line-numbered warning for malformed YAML without throwing', () => {
    const src = [
      '---',
      'description: valid',
      'broken: [unclosed',
      '---',
      'Body content',
    ].join('\n');

    const result = parseFrontmatter(src);
    expect(result.hasFrontmatter).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]?.line).toBeGreaterThanOrEqual(2);
    expect(result.body).toBe('Body content');
  });

  it('warns when frontmatter is not a key-value mapping', () => {
    const src = '---\n- item1\n- item2\n---\nBody';
    const result = parseFrontmatter(src);
    expect(result.warnings).toHaveLength(1);
    expect(result.data).toEqual({});
  });
});
