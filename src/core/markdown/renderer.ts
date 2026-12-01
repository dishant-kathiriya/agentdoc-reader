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
import 'prismjs/components/prism-markup'; // HTML / XML
import 'prismjs/components/prism-powershell';
import 'prismjs/components/prism-toml';
import 'prismjs/components/prism-ini';
import 'prismjs/components/prism-docker';
import 'prismjs/components/prism-graphql';
import 'prismjs/components/prism-java'; // requires clike (already loaded)
import 'prismjs/components/prism-c'; // requires clike (already loaded)
import 'prismjs/components/prism-cpp'; // requires c (must follow c)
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
  html: 'markup',
  xml: 'markup',
  ps1: 'powershell',
  dockerfile: 'docker',
  mmd: 'mermaid',
  'mermaid-diagram': 'mermaid',
};

const EXTERNAL_DIAGRAM_TYPES: Record<string, string> = {
  plantuml: 'PlantUML',
  puml: 'PlantUML',
  uml: 'PlantUML',
  dot: 'Graphviz',
  graphviz: 'Graphviz',
};

const CALLOUT_TYPES = ['note', 'tip', 'important', 'warning', 'caution'] as const;
type CalloutType = (typeof CALLOUT_TYPES)[number];

const CALLOUT_ICONS: Record<CalloutType, string> = {
  note: 'ℹ️',
  tip: '💡',
  important: '❗',
  warning: '⚠️',
  caution: '🔴',
};

const CALLOUT_LABELS: Record<CalloutType, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution',
};

/**
 * Post-process rendered HTML to transform GitHub-style callouts:
 *   > [!NOTE]
 *   > Content
 * into semantic <blockquote class="callout callout-note"> blocks.
 */
function transformCallouts(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]([\s\S]*?)<\/p>/gi,
    (_match, rawType: string, rest: string) => {
      const type = rawType.toLowerCase() as CalloutType;
      const icon = CALLOUT_ICONS[type] ?? '';
      const label = CALLOUT_LABELS[type] ?? rawType;
      const body = rest.trim();
      return (
        `<blockquote class="callout callout-${type}">` +
        `<p class="callout-title"><span class="callout-icon" aria-hidden="true">${icon}</span>${label}</p>` +
        (body ? `<p class="callout-body">${body}</p>` : '')
      );
    }
  );
}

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
    const rawInfo = token.info.trim().split(/[\s,]+/)[0] ?? '';
    const langLower = rawInfo.replace(/^\{+|\}+$/g, '').toLowerCase();
    const resolvedLang = LANGUAGE_ALIASES[langLower] ?? langLower;
    const code = token.content;

    if (resolvedLang === 'mermaid') {
      hasMermaid = true;
      const encoded = escapeHtmlAttr(code);
      const b64 = Buffer.from(code, 'utf8').toString('base64');
      return `<div class="mermaid-block" data-mermaid-b64="${b64}" data-mermaid-source="${encoded}"><pre class="mermaid-source"><code>${escapeHtmlText(code)}</code></pre></div>\n`;
    }

    if (EXTERNAL_DIAGRAM_TYPES[langLower] || EXTERNAL_DIAGRAM_TYPES[resolvedLang]) {
      const diagramName = EXTERNAL_DIAGRAM_TYPES[langLower] ?? EXTERNAL_DIAGRAM_TYPES[resolvedLang] ?? 'Diagram';
      const langAttr = escapeHtmlAttr(resolvedLang || langLower);
      return `<div class="external-diagram-block" data-diagram-type="${escapeHtmlAttr(diagramName)}"><div class="diagram-notice"><span class="diagram-notice-icon">📐</span><span class="diagram-notice-text">${escapeHtmlText(diagramName)} Diagram</span></div><div class="code-block-wrapper" data-language="${langAttr}"><pre class="language-${langAttr}"><code>${escapeHtmlText(code)}</code></pre></div></div>\n`;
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
  const withCallouts = transformCallouts(dirtyHtml);
  const safeHtml = sanitizeMarkdownHtml(withCallouts);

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
