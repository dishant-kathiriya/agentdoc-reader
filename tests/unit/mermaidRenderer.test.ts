import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sanitizeMock } = vi.hoisted(() => ({
  sanitizeMock: vi.fn((svg: string) =>
    svg
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/\son\w+="[^"]*"/gi, '')
  ),
}));

vi.mock('dompurify', () => ({
  default: {
    sanitize: sanitizeMock,
  },
}));

import {
  renderMermaidBlocks,
  sanitizeMermaidSvg,
  type MermaidApi,
} from '../../webview/src/services/mermaidRenderer';

interface MockElement {
  tagName: string;
  className: string;
  textContent: string;
  innerHTML: string;
  style: Record<string, string>;
  attributes: Record<string, string>;
  children: MockElement[];
  listeners: Record<string, Array<(e?: unknown) => void>>;
  classList: {
    toggle: (cls: string, force?: boolean) => void;
    add: (cls: string) => void;
    remove: (cls: string) => void;
  };
  setAttribute: (k: string, v: string) => void;
  getAttribute: (k: string) => string | null;
  appendChild: (child: MockElement) => void;
  append: (...nodes: MockElement[]) => void;
  addEventListener: (ev: string, fn: (e?: unknown) => void) => void;
  querySelectorAll: (sel: string) => MockElement[];
  querySelector: (sel: string) => MockElement | null;
}

function createMockElement(tagName: string): MockElement {
  const el: MockElement = {
    tagName,
    className: '',
    textContent: '',
    innerHTML: '',
    style: {},
    attributes: {},
    children: [],
    listeners: {},
    classList: {
      toggle: () => {},
      add: () => {},
      remove: () => {},
    },
    setAttribute(k, v) {
      this.attributes[k] = v;
    },
    getAttribute(k) {
      return this.attributes[k] ?? null;
    },
    appendChild(child) {
      this.children.push(child);
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    addEventListener(ev, fn) {
      this.listeners[ev] = this.listeners[ev] ?? [];
      this.listeners[ev].push(fn);
    },
    querySelectorAll() {
      return [];
    },
    querySelector() {
      return null;
    },
  };
  return el;
}

beforeEach(() => {
  sanitizeMock.mockClear();
  (globalThis as unknown as { window: unknown }).window = {
    document: {
      createElement: (tag: string) => createMockElement(tag),
    },
  };
});

describe('mermaidRenderer', () => {
  it('sanitizes SVG while forbidding foreignObject, script, and event attributes', () => {
    const dirty =
      '<svg><script>alert(1)</script><foreignObject><div>hi</div></foreignObject><g onload="alert(1)"><text>Node A</text></g></svg>';
    const clean = sanitizeMermaidSvg(dirty);

    expect(sanitizeMock).toHaveBeenCalledWith(
      dirty,
      expect.objectContaining({
        USE_PROFILES: { svg: true, svgFilters: true },
        FORBID_TAGS: expect.arrayContaining(['script', 'foreignObject']),
        FORBID_ATTR: expect.arrayContaining(['onerror', 'onload', 'onclick']),
      })
    );
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('<foreignObject');
    expect(clean).not.toContain('onload');
    expect(clean).toContain('<text>Node A</text>');
  });

  it('renders multiple diagrams with htmlLabels: false and strict securityLevel', async () => {
    const block1 = createMockElement('div');
    block1.setAttribute('data-mermaid-source', 'graph TD\nA-->B');
    const block2 = createMockElement('div');
    block2.setAttribute('data-mermaid-source', 'sequenceDiagram\nA->>B: Hi');

    const container = createMockElement('article');
    container.querySelectorAll = () => [block1, block2];

    const initSpy = vi.fn();
    const renderSpy = vi.fn(async (id: string) => ({
      svg: `<svg id="${id}"><text>Rendered</text></svg>`,
    }));
    const mockMermaid: MermaidApi = { initialize: initSpy, render: renderSpy };

    await renderMermaidBlocks(container as unknown as HTMLElement, 'graphite-dark', {
      loadMermaid: async () => mockMermaid,
    });

    expect(initSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        securityLevel: 'strict',
        htmlLabels: false,
        flowchart: { htmlLabels: false },
      })
    );
    expect(renderSpy).toHaveBeenCalledTimes(2);
    expect(block1.children.some((c) => c.className === 'mermaid-toolbar')).toBe(true);
    expect(block2.children.some((c) => c.className === 'mermaid-toolbar')).toBe(true);
  });

  it('shows visible fallback on invalid syntax and dynamic import failure', async () => {
    const block = createMockElement('div');
    block.setAttribute('data-mermaid-source', 'invalid%%%');
    const container = createMockElement('article');
    container.querySelectorAll = () => [block];

    await renderMermaidBlocks(container as unknown as HTMLElement, 'paper-light', {
      loadMermaid: async () => ({
        initialize: () => {},
        render: async () => {
          throw new Error('Syntax error in text');
        },
      }),
    });

    expect(block.children[0]?.className).toBe('mermaid-error');
    expect(block.children[0]?.textContent).toContain('Syntax error in text');
    expect(block.children[1]?.className).toBe('mermaid-source');

    const blockImportErr = createMockElement('div');
    blockImportErr.setAttribute('data-mermaid-source', 'graph TD\nA-->B');
    container.querySelectorAll = () => [blockImportErr];

    await renderMermaidBlocks(container as unknown as HTMLElement, 'midnight', {
      loadMermaid: async () => {
        throw new Error('Chunk load failed');
      },
    });

    expect(blockImportErr.children[0]?.className).toBe('mermaid-error');
    expect(blockImportErr.children[0]?.textContent).toContain('Chunk load failed');
  });

  it('aborts stale renders without overwriting newer DOM content', async () => {
    const block = createMockElement('div');
    block.setAttribute('data-mermaid-source', 'graph TD\nA-->B');
    block.innerHTML = 'SENTINEL_NEWER_CONTENT';

    const container = createMockElement('article');
    container.querySelectorAll = () => [block];

    const controller = new AbortController();
    await renderMermaidBlocks(container as unknown as HTMLElement, 'emerald-dark', {
      signal: controller.signal,
      loadMermaid: async () => {
        controller.abort();
        return {
          initialize: () => {},
          render: async () => ({ svg: '<svg></svg>' }),
        };
      },
    });

    expect(block.innerHTML).toBe('SENTINEL_NEWER_CONTENT');
    expect(block.children).toHaveLength(0);
  });
});
