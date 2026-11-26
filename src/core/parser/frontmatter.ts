import * as yaml from 'js-yaml';

export interface FrontmatterWarning {
  line: number;
  message: string;
}

export interface ParsedFrontmatter {
  hasFrontmatter: boolean;
  raw: string | null;
  data: Record<string, unknown>;
  body: string;
  bodyStartLine: number;
  warnings: FrontmatterWarning[];
}

const FRONTMATTER_REGEX = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
const EMPTY_FRONTMATTER_REGEX = /^---\r?\n---(?:\r?\n|$)/;

export function parseFrontmatter(source: string): ParsedFrontmatter {
  if (EMPTY_FRONTMATTER_REGEX.test(source)) {
    const match = source.match(EMPTY_FRONTMATTER_REGEX);
    const matchedLen = match?.[0].length ?? 0;
    return {
      hasFrontmatter: true,
      raw: '',
      data: {},
      body: source.slice(matchedLen),
      bodyStartLine: 3,
      warnings: [],
    };
  }

  const match = source.match(FRONTMATTER_REGEX);
  if (!match) {
    return {
      hasFrontmatter: false,
      raw: null,
      data: {},
      body: source,
      bodyStartLine: 1,
      warnings: [],
    };
  }

  const fullMatch = match[0];
  const rawYaml = match[1] ?? '';
  const body = source.slice(fullMatch.length);
  const bodyStartLine = fullMatch.split(/\r?\n/).length;
  const warnings: FrontmatterWarning[] = [];
  let data: Record<string, unknown> = {};

  try {
    // js-yaml v4+ yaml.load() uses DEFAULT_SCHEMA (safe by default, no JS execution)
    const loaded = yaml.load(rawYaml);
    if (loaded === null || loaded === undefined) {
      data = {};
    } else if (typeof loaded === 'object' && !Array.isArray(loaded)) {
      data = loaded as Record<string, unknown>;
    } else {
      warnings.push({
        line: 2,
        message: 'YAML frontmatter must be a key-value mapping object.',
      });
    }
  } catch (err) {
    const yamlErr = err as { mark?: { line?: number }; message?: string };
    const lineOffset = typeof yamlErr.mark?.line === 'number' ? yamlErr.mark.line : 0;
    warnings.push({
      line: 2 + lineOffset,
      message: yamlErr.message
        ? `Malformed YAML frontmatter: ${yamlErr.message.split('\n')[0]}`
        : 'Malformed YAML frontmatter.',
    });
  }

  return {
    hasFrontmatter: true,
    raw: rawYaml,
    data,
    body,
    bodyStartLine,
    warnings,
  };
}
