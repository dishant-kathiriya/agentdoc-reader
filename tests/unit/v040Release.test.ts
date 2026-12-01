import { describe, expect, it, vi } from 'vitest';
import { renderMarkdownDocument } from '../../src/core/markdown/renderer';
import {
  BODY_FONT_OPTIONS,
  CODE_FONT_OPTIONS,
  DEFAULT_EXTENSION_SETTINGS,
  ExtensionSettingsSchema,
  FONT_CATEGORIES,
  THEME_IDS,
  getTypographyCssVariables,
} from '../../src/shared/ipc';
import { renderMermaidBlocks, type MermaidApi } from '../../webview/src/services/mermaidRenderer';
import { THEME_LIST, THEMES, getMermaidThemeConfig } from '../../webview/src/themes/themes';

function hexToRgb(hex: string): [number, number, number] {
  let clean = hex.replace('#', '');
  if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
  const num = Number.parseInt(clean, 16);
  return [num >> 16, (num >> 8) & 255, num & 255];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const sc = c / 255;
    return sc <= 0.03928 ? sc / 12.92 : Math.pow((sc + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (rs ?? 0) + 0.7152 * (gs ?? 0) + 0.0722 * (bs ?? 0);
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = relLuminance(hexToRgb(hex1));
  const l2 = relLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('AgentStack 0.4.0 Release Suite', () => {
  describe('Phase 1: Mermaid Rendering Pipeline Fixes', () => {
    it('recognizes mermaid, mmd, mermaid-diagram, and {mermaid} fences and sets hasMermaid', () => {
      const md = [
        '```mermaid',
        'flowchart TD',
        '  A[Client] --> B[API]',
        '```',
        '',
        '```mmd',
        'sequenceDiagram',
        '  Alice->>Bob: Hi',
        '```',
        '',
        '```mermaid-diagram',
        'pie title Stats',
        '  "A" : 40',
        '  "B" : 60',
        '```',
        '',
        '```{mermaid}',
        'gitGraph',
        '  commit',
        '```',
      ].join('\n');

      const res = renderMarkdownDocument(md);
      expect(res.hasMermaid).toBe(true);
      const matches = res.html.match(/class="mermaid-block"/g) ?? [];
      expect(matches).toHaveLength(4);
      expect(res.html).toContain('data-mermaid-source="flowchart TD');
    });

    it('catches mermaid.initialize failures gracefully and renders fallback error without unhandled rejection', async () => {
      const fakeBlock = {
        getAttribute: (name: string) =>
          name === 'data-mermaid-source' ? 'flowchart TD\n  A-->B' : null,
        innerHTML: '',
        append: vi.fn(),
        appendChild: vi.fn(),
      };
      const container = {
        querySelectorAll: () => [fakeBlock],
      } as unknown as HTMLElement;

      const createdNodes: Array<{ className: string; textContent: string }> = [];
      const mockDoc = {
        createElement: (tag: string) => {
          const el = {
            tagName: tag.toUpperCase(),
            className: '',
            textContent: '',
            setAttribute: vi.fn(),
            appendChild: vi.fn(),
          };
          createdNodes.push(el);
          return el;
        },
      };
      vi.stubGlobal('window', { document: mockDoc });

      const failingInitApi: MermaidApi = {
        initialize: () => {
          throw new Error('Init boom');
        },
        render: async () => ({ svg: '<svg></svg>' }),
      };

      await expect(
        renderMermaidBlocks(container, 'graphite-dark', {
          loadMermaid: async () => failingInitApi,
        })
      ).resolves.toBeUndefined();

      expect(createdNodes.some((n) => n.className === 'mermaid-error')).toBe(true);
      expect(
        createdNodes.some((n) => n.textContent.includes('Mermaid initialization failed: Init boom'))
      ).toBe(true);
      vi.unstubAllGlobals();
    });
  });

  describe('Phase 2: Advanced Typography & Word-Inspired Formatting', () => {
    it('organizes fonts into System Fonts, Sans Serif, Serif, and Monospace with live preview stacks', () => {
      expect(FONT_CATEGORIES).toEqual(['System Fonts', 'Sans Serif', 'Serif', 'Monospace']);
      const allLabels = [...BODY_FONT_OPTIONS, ...CODE_FONT_OPTIONS].map((f) => f.label);
      for (const requiredFont of [
        'Inter',
        'Segoe UI',
        'Arial',
        'Roboto',
        'Open Sans',
        'Lato',
        'Source Sans 3',
        'Georgia',
        'Merriweather',
        'Cambria',
        'Verdana',
        'Tahoma',
        'Trebuchet MS',
        'Palatino',
        'Garamond',
        'JetBrains Mono',
        'Fira Code',
        'Cascadia Code',
        'Consolas',
        'Monaco',
      ]) {
        expect(allLabels).toContain(requiredFont);
      }
    });

    it('supports 10-32px font size, alignment, B/I/U/S, color, highlight, and independent code/blockquote settings', () => {
      const parsed = ExtensionSettingsSchema.parse({
        theme: 'royal-purple',
        confirmExternalLinks: true,
        fontSizePx: 32,
        lineHeight: 2.4,
        inlineCodeFontSizePx: 16,
        blockquoteFontSizePx: 18,
        blockquoteItalic: true,
        textAlign: 'justify',
        readingBold: true,
        readingItalic: true,
        readingUnderline: true,
        readingStrikethrough: true,
        customTextColor: '#F3EFFC',
        customHighlightColor: '#433070',
      });

      expect(parsed.fontSizePx).toBe(32);
      expect(parsed.textAlign).toBe('justify');
      expect(parsed.readingUnderline).toBe(true);
      expect(parsed.readingStrikethrough).toBe(true);

      const cssVars = getTypographyCssVariables(parsed);
      expect(cssVars['--doc-font-size']).toBe('32px');
      expect(cssVars['--doc-text-align']).toBe('justify');
      expect(cssVars['--doc-body-font-weight']).toBe('600');
      expect(cssVars['--doc-body-font-style']).toBe('italic');
      expect(cssVars['--doc-body-text-decoration']).toBe('underline line-through');
      expect(cssVars['--doc-inline-code-font-size']).toBe('16px');
      expect(cssVars['--doc-blockquote-font-size']).toBe('18px');
      expect(cssVars['--doc-blockquote-font-style']).toBe('italic');
      expect(cssVars['--doc-custom-text-color']).toBe('#F3EFFC');
      expect(cssVars['--doc-custom-highlight-color']).toBe('#433070');
    });

    it('migrates legacy 0.2.x/0.3.0 settings cleanly with safe defaults', () => {
      const legacy = ExtensionSettingsSchema.parse({
        theme: 'midnight',
        confirmExternalLinks: false,
      });
      expect(legacy.theme).toBe('midnight');
      expect(legacy.fontSizePx).toBe(DEFAULT_EXTENSION_SETTINGS.fontSizePx);
      expect(legacy.textAlign).toBe('left');
      expect(legacy.readingBold).toBe(false);
      expect(legacy.customTextColor).toBe('');
    });
  });

  describe('Phase 3: 10 Built-in Themes & WCAG Contrast Verification', () => {
    it('contains exactly 10 themes including Royal Purple and Forest Night', () => {
      expect(THEME_IDS).toHaveLength(10);
      expect(THEME_LIST).toHaveLength(10);
      expect(THEMES['royal-purple']?.name).toBe('Royal Purple');
      expect(THEMES['forest-night']?.name).toBe('Forest Night');
    });

    it('verifies all 10 themes exceed WCAG AA contrast (>= 4.5:1) for body and heading text', () => {
      const report: Record<string, { primary: number; heading: number; secondary: number }> = {};
      for (const theme of THEME_LIST) {
        const bg = theme.tokens['--bg-primary'];
        const primary = contrastRatio(theme.tokens['--text-primary'], bg);
        const heading = contrastRatio(theme.tokens['--text-heading'], bg);
        const secondary = contrastRatio(theme.tokens['--text-secondary'], bg);
        report[theme.id] = {
          primary: Number(primary.toFixed(2)),
          heading: Number(heading.toFixed(2)),
          secondary: Number(secondary.toFixed(2)),
        };
        expect(primary).toBeGreaterThanOrEqual(4.5);
        expect(heading).toBeGreaterThanOrEqual(4.5);
        expect(secondary).toBeGreaterThanOrEqual(4.5);
      }
      // Verify Mermaid configs resolve cleanly for Royal Purple and Forest Night
      expect(getMermaidThemeConfig('royal-purple').darkMode).toBe(true);
      expect(getMermaidThemeConfig('forest-night').darkMode).toBe(true);
    });
  });
});
