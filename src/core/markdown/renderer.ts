import MarkdownIt from 'markdown-it';
import footnotePlugin from 'markdown-it-footnote';
import taskListsPlugin from 'markdown-it-task-lists';
import Prism from 'prismjs';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-jsx';
import 'prismjs/components/prism-tsx';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-markdown';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-diff';
import { parseFrontmatter, type FrontmatterWarning } from '../parser/frontmatter';
import { sanitizeMarkdownHtml } from './sanitizer';

export interface TocHeading {
  id: string;
  text: string;
  level: number;
}

export interface RenderedMarkdown {
  html: string;
  toc: TocHeading[];
  frontmatter: {
    hasFrontmatter: boolean;
    data: Record<string, unknown>;
    warnings: FrontmatterWarning[];
  };
  hasMermaid: boolean;
}

const LANGUAGE_ALIASES: Record<string, string> = {
  js: 'javascript',
  ts: 'typescript',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  yml: 'yaml',
  md: 'markdown',
  py: 'python',
  rs: 'rust',
};

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base || 'section';
}

export function renderMarkdownDocument(source: string): RenderedMarkdown {
  const fm = parseFrontmatter(source);
  const toc: TocHeading[] = [];
  const slugCounts = new Map<string, number>();
  let hasMermaid = false;

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: false,
  });

  md.use(footnotePlugin);
  md.use(taskListsPlugin, { enabled: false, label: true });

  // Extract headings and assign deterministic unique anchor IDs
  const defaultHeadingOpen =
    md.renderer.rules.heading_open ??
    ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options));

  md.renderer.rules.heading_open = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const inlineToken = tokens[idx + 1];
    if (token && inlineToken && inlineToken.type === 'inline') {
      const level = Number.parseInt(token.tag.slice(1), 10) || 1;
      const text = inlineToken.content.trim();
      const baseSlug = slugifyHeading(text);
      const count = slugCounts.get(baseSlug) ?? 0;
      slugCounts.set(baseSlug, count + 1);
      const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;

      token.attrSet('id', id);
      if (level >= 1 && level <= 6) {
        toc.push({ id, text, level });
      }
    }
    return defaultHeadingOpen(tokens, idx, options, env, self);
  };

  // Syntax highlight code blocks & emit safe Mermaid placeholders
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    if (!token) {
      return '';
    }
    const rawInfo = token.info.trim().split(/\s+/)[0] ?? '';
    const langLower = rawInfo.toLowerCase();
    const resolvedLang = LANGUAGE_ALIASES[langLower] ?? langLower;
    const code = token.content;

    if (resolvedLang === 'mermaid') {
      hasMermaid = true;
      const encoded = escapeHtmlAttr(code);
      return `<div class="mermaid-block" data-mermaid-source="${encoded}"><pre class="mermaid-source"><code>${escapeHtmlText(code)}</code></pre></div>\n`;
    }

    const grammar = resolvedLang ? Prism.languages[resolvedLang] : undefined;
    const highlighted = grammar
      ? Prism.highlight(code, grammar, resolvedLang)
      : escapeHtmlText(code);

    const langAttr = escapeHtmlAttr(resolvedLang || 'plaintext');
    const langClass = resolvedLang ? `language-${langAttr}` : 'language-plaintext';

    return `<div class="code-block-wrapper" data-language="${langAttr}"><pre class="${langClass}"><code class="${langClass}">${highlighted}</code></pre></div>\n`;
  };

  const dirtyHtml = md.render(fm.body);
  const safeHtml = sanitizeMarkdownHtml(dirtyHtml);

  return {
    html: safeHtml,
    toc,
    frontmatter: {
      hasFrontmatter: fm.hasFrontmatter,
      data: fm.data,
      warnings: fm.warnings,
    },
    hasMermaid,
  };
}
