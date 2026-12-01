import { describe, expect, it, vi } from 'vitest';
import { renderMarkdownDocument } from '../../src/core/markdown/renderer';
import { extractMermaidSource, renderMermaidBlocks, type MermaidApi } from '../../webview/src/services/mermaidRenderer';

const FAMNEST_LINE = 'Device <-->|Socket.IO: location.updated, group.watch, sos.*| IO["Socket.IO Server"]';

function makeBlock(attrs: Record<string, string>, codeText?: string): HTMLElement {
  return {
    getAttribute: (name: string) => attrs[name] ?? null,
    querySelector: (sel: string) =>
      sel === 'pre.mermaid-source code' && codeText !== undefined
        ? { textContent: codeText }
        : null,
    innerHTML: '',
    append: vi.fn(),
    appendChild: vi.fn(),
  } as unknown as HTMLElement;
}

describe('Mermaid Regression Fix Verification (0.4.0)', () => {
  describe('Test 1 & 3: Sanitization, UTF-8 Base64 & <--> Operators', () => {
    it('encodes FamNest <--> source in data-mermaid-b64 and preserves UTF-8, Unicode, quotes, and newlines', () => {
      const source = [
        'flowchart LR',
        `  ${FAMNEST_LINE}`,
        '  API["Express API (index.js)"] -->|"REST → 0.01° 🚀"| Mongo[("MongoDB \'rs0\'")]',
        '  Worker <-- Cache',
      ].join('\n');

      const md = `\`\`\`mermaid\n${source}\n\`\`\``;
      const rendered = renderMarkdownDocument(md);

      expect(rendered.hasMermaid).toBe(true);
      expect(rendered.html).toContain('class="mermaid-block"');
      expect(rendered.html).toContain('data-mermaid-b64="');

      const match = rendered.html.match(/data-mermaid-b64="([^"]+)"/);
      expect(match?.[1]).toBeTruthy();
      const decoded = Buffer.from(match![1]!, 'base64').toString('utf8');
      expect(decoded).toBe(`${source}\n`);
    });

    it('renders multiple Mermaid blocks and all supported fence aliases (mermaid, mmd, mermaid-diagram, {mermaid})', async () => {
      const md = [
        '```mermaid\nflowchart LR\n  A <--> B\n```',
        '```mmd\nsequenceDiagram\n  A->>B: Hi\n```',
        '```mermaid-diagram\npie\n  "A": 50\n  "B": 50\n```',
        '```{mermaid}\nstateDiagram-v2\n  [*] --> Active\n```',
      ].join('\n\n');

      const rendered = renderMarkdownDocument(md);
      expect(rendered.hasMermaid).toBe(true);
      const b64Matches = [...rendered.html.matchAll(/data-mermaid-b64="([^"]+)"/g)];
      expect(b64Matches).toHaveLength(4);

      const blocks = b64Matches.map((m) => makeBlock({ 'data-mermaid-b64': m[1]! }));
      const container = { querySelectorAll: () => blocks } as unknown as HTMLElement;

      const receivedSources: string[] = [];
      const mockDoc = {
        createElement: (tag: string) => {
          const el: Record<string, unknown> = {
            tagName: tag.toUpperCase(),
            className: '',
            textContent: '',
            style: {},
            setAttribute: vi.fn(),
            appendChild: vi.fn(),
            append: vi.fn(),
            addEventListener: vi.fn(),
          };
          return el;
        },
        body: { appendChild: vi.fn(), removeChild: vi.fn() },
      };
      vi.stubGlobal('window', { document: mockDoc });

      const fakeApi: MermaidApi = {
        initialize: vi.fn(),
        render: vi.fn(async (_id: string, text: string) => {
          receivedSources.push(text);
          return { svg: '<svg xmlns="http://www.w3.org/2000/svg"><g></g></svg>' };
        }),
      };

      await renderMermaidBlocks(container, 'graphite-dark', {
        loadMermaid: async () => fakeApi,
      });

      expect(receivedSources).toHaveLength(4);
      expect(receivedSources[0]).toContain('A <--> B');
      vi.unstubAllGlobals();
    });
  });

  describe('Test 2: extractMermaidSource Fallback Priority & Edge Cases', () => {
    it('prioritizes valid data-mermaid-b64 over data-mermaid-source and pre.mermaid-source code', () => {
      const b64 = Buffer.from('flowchart LR\n  A <--> B', 'utf8').toString('base64');
      const block = makeBlock(
        { 'data-mermaid-b64': b64, 'data-mermaid-source': 'stale-source' },
        'stale-pre-code'
      );
      expect(extractMermaidSource(block)).toBe('flowchart LR\n  A <--> B');
    });

    it('falls back to data-mermaid-source when data-mermaid-b64 is missing', () => {
      const block = makeBlock({ 'data-mermaid-source': 'flowchart TD\n  X --> Y' }, 'pre-code');
      expect(extractMermaidSource(block)).toBe('flowchart TD\n  X --> Y');
    });

    it('falls back to pre.mermaid-source code when both attributes are missing', () => {
      const block = makeBlock({}, 'flowchart LR\n  P --> Q');
      expect(extractMermaidSource(block)).toBe('flowchart LR\n  P --> Q');
    });

    it('falls back gracefully on invalid Base64 without throwing', () => {
      const block = makeBlock(
        { 'data-mermaid-b64': '%%%not-valid-base64%%%', 'data-mermaid-source': 'flowchart TD\n  OK --> Done' }
      );
      expect(extractMermaidSource(block)).toBe('flowchart TD\n  OK --> Done');
    });

    it('returns null for empty or whitespace-only Mermaid source and skips safely', async () => {
      const emptyBlock = makeBlock({ 'data-mermaid-b64': '', 'data-mermaid-source': '   ' }, '  ');
      expect(extractMermaidSource(emptyBlock)).toBeNull();

      const container = { querySelectorAll: () => [emptyBlock] } as unknown as HTMLElement;
      const fakeApi: MermaidApi = {
        initialize: vi.fn(),
        render: vi.fn(async () => ({ svg: '<svg></svg>' })),
      };
      await expect(
        renderMermaidBlocks(container, 'graphite-dark', { loadMermaid: async () => fakeApi })
      ).resolves.toBeUndefined();
      expect(fakeApi.render).not.toHaveBeenCalled();
    });

    it('handles malformed Mermaid syntax by rendering .mermaid-error without crashing', async () => {
      const badBlock = makeBlock({
        'data-mermaid-b64': Buffer.from('flowchart TD\n  A --> [Broken', 'utf8').toString('base64'),
      });
      const container = { querySelectorAll: () => [badBlock] } as unknown as HTMLElement;
      const created: Array<{ className: string; textContent: string }> = [];
      vi.stubGlobal('window', {
        document: {
          createElement: (tag: string) => {
            const el = { tagName: tag.toUpperCase(), className: '', textContent: '', setAttribute: vi.fn(), appendChild: vi.fn() };
            created.push(el);
            return el;
          },
          getElementById: () => null,
        },
      });

      const fakeApi: MermaidApi = {
        initialize: vi.fn(),
        render: vi.fn(async () => {
          throw new Error('Syntax error in text');
        }),
      };

      await expect(
        renderMermaidBlocks(container, 'graphite-dark', { loadMermaid: async () => fakeApi })
      ).resolves.toBeUndefined();
      expect(created.some((c) => c.className === 'mermaid-error' && c.textContent.includes('Syntax error in text'))).toBe(true);
      vi.unstubAllGlobals();
    });
  });
});
