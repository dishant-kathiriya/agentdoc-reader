import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('dompurify', () => ({
  default: {
    sanitize: vi.fn((svg: string) => svg),
  },
}));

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
      add: (cls: string) => {
        el.className = el.className ? `${el.className} ${cls}` : cls;
      },
      remove: (cls: string) => {
        el.className = el.className.replace(new RegExp(`\\b${cls}\\b`, 'g'), '').trim();
      },
    },
    setAttribute(k, v) {
      this.attributes[k] = v;
      if (k === 'class') this.className = v;
    },
    getAttribute(k) {
      if (k === 'class') return this.className;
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
    querySelectorAll(sel) {
      const results: MockElement[] = [];
      const traverse = (node: MockElement) => {
        for (const child of node.children) {
          if (sel === 'svg' && child.tagName.toLowerCase() === 'svg') results.push(child);
          else if (sel.startsWith('.') && child.className.includes(sel.slice(1))) results.push(child);
          traverse(child);
        }
      };
      traverse(this);
      return results;
    },
    querySelector(sel) {
      const all = this.querySelectorAll(sel);
      return all[0] ?? null;
    },
  };
  return el;
}

beforeEach(() => {
  (globalThis as unknown as { window: unknown }).window = {
    document: {
      createElement: (tag: string) => createMockElement(tag),
      getElementById: () => null,
    },
  };
});

const tempDirs: string[] = [];
function createTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      try {
        fs.rmSync(dir, { recursive: true, force: true });
      } catch {}
    }
  }
});

import { renderMarkdownDocument } from '../../src/core/markdown/renderer';
import { resolveWorkspaceImagesInHtml } from '../../src/core/file-system/documentLoader';
import { renderMermaidBlocks } from '../../webview/src/services/mermaidRenderer';

describe('Phase 4 Advanced Markdown Diagram & Chart Support', () => {
  describe('1. Mermaid code fence detection and language aliases', () => {
    it('detects mermaid, mmd, and mermaid-diagram fences', () => {
      const md1 = '```mermaid\nflowchart TD\n  A-->B\n```';
      const res1 = renderMarkdownDocument(md1);
      expect(res1.hasMermaid).toBe(true);
      expect(res1.html).toContain('class="mermaid-block"');
      expect(res1.html).toContain('data-mermaid-source');

      const md2 = '```mmd\nsequenceDiagram\n  Alice->>Bob: Hello\n```';
      const res2 = renderMarkdownDocument(md2);
      expect(res2.hasMermaid).toBe(true);
      expect(res2.html).toContain('class="mermaid-block"');

      const md3 = '```mermaid-diagram\nclassDiagram\n  class Animal\n```';
      const res3 = renderMarkdownDocument(md3);
      expect(res3.hasMermaid).toBe(true);
      expect(res3.html).toContain('class="mermaid-block"');
    });

    it('safely wraps external diagram formats without arbitrary execution', () => {
      const plantUmlMd = '```plantuml\n@startuml\nBob -> Alice\n@enduml\n```';
      const res1 = renderMarkdownDocument(plantUmlMd);
      expect(res1.hasMermaid).toBe(false);
      expect(res1.html).toContain('class="external-diagram-block"');
      expect(res1.html).toContain('data-diagram-type="PlantUML"');
      expect(res1.html).toContain('PlantUML Diagram');

      const dotMd = '```graphviz\ndigraph G {\n  a -> b;\n}\n```';
      const res2 = renderMarkdownDocument(dotMd);
      expect(res2.hasMermaid).toBe(false);
      expect(res2.html).toContain('class="external-diagram-block"');
      expect(res2.html).toContain('data-diagram-type="Graphviz"');
      expect(res2.html).toContain('Graphviz Diagram');
    });
  });

  describe('2. Mermaid diagram types rendering with fallback and sanitization', () => {
    const diagramTypes = [
      { name: 'Flowchart', src: 'flowchart TD\n  A[Start] --> B[End]' },
      { name: 'Sequence Diagram', src: 'sequenceDiagram\n  Client->>Server: Request\n  Server-->>Client: Response' },
      { name: 'Class Diagram', src: 'classDiagram\n  class User {\n    +String name\n  }' },
      { name: 'ER Diagram', src: 'erDiagram\n  USER ||--o{ ORDER : places' },
      { name: 'State Diagram', src: 'stateDiagram-v2\n  [*] --> Active\n  Active --> [*]' },
      { name: 'Gantt Chart', src: 'gantt\n  title Project\n  section Dev\n  Task1 :done, 2026-01-01, 10d' },
      { name: 'Pie Chart', src: 'pie title Pets\n  "Dogs" : 386\n  "Cats" : 85' },
      { name: 'Git Graph', src: 'gitGraph\n  commit\n  branch feature\n  checkout feature\n  commit' },
      { name: 'Mindmap', src: 'mindmap\n  root((Tech Stack))\n    NodeJS\n    MongoDB' },
      { name: 'Architecture Diagram', src: 'architecture-beta\n  group api(cloud)[API]\n  service db(database)[MongoDB] in api' },
    ];

    it.each(diagramTypes)('successfully renders $name', async ({ src }) => {
      const container = createMockElement('div');
      const block = createMockElement('div');
      block.className = 'mermaid-block';
      block.setAttribute('data-mermaid-source', src);
      container.querySelectorAll = () => [block];

      const mockSvg = '<svg viewBox="0 0 100 100"><g><text>Diagram</text></g></svg>';
      const renderMock = vi.fn().mockResolvedValue({ svg: mockSvg });
      const mockMermaidApi = {
        initialize: vi.fn(),
        render: renderMock,
      };

      await renderMermaidBlocks(container as unknown as HTMLElement, 'graphite-dark', {
        loadMermaid: async () => mockMermaidApi,
      });

      expect(renderMock).toHaveBeenCalled();
      expect(block.children.some((c) => c.className === 'mermaid-toolbar')).toBe(true);
    });

    it('handles malformed Mermaid syntax gracefully without crashing or breaking document', async () => {
      const container = createMockElement('div');
      const block = createMockElement('div');
      block.className = 'mermaid-block';
      block.setAttribute('data-mermaid-source', 'invalid syntax ??? :::');
      container.querySelectorAll = () => [block];

      const renderMock = vi.fn().mockRejectedValue(new Error('Parse error on line 1'));
      const mockMermaidApi = {
        initialize: vi.fn(),
        render: renderMock,
      };

      await renderMermaidBlocks(container as unknown as HTMLElement, 'graphite-dark', {
        loadMermaid: async () => mockMermaidApi,
      });

      expect(block.children.some((c) => c.className === 'mermaid-error')).toBe(true);
      expect(block.children[0]?.textContent).toContain('Mermaid diagram error: Parse error on line 1');
      expect(block.children.some((c) => c.className === 'mermaid-source')).toBe(true);
    });

    it('cancels Mermaid rendering when AbortSignal is triggered during switching', async () => {
      const container = createMockElement('div');
      const block = createMockElement('div');
      block.className = 'mermaid-block';
      block.setAttribute('data-mermaid-source', 'flowchart TD\n A-->B');
      container.querySelectorAll = () => [block];

      const controller = new AbortController();
      controller.abort();

      const renderMock = vi.fn().mockResolvedValue({ svg: '<svg></svg>' });
      const mockMermaidApi = {
        initialize: vi.fn(),
        render: renderMock,
      };

      await renderMermaidBlocks(container as unknown as HTMLElement, 'graphite-dark', {
        signal: controller.signal,
        loadMermaid: async () => mockMermaidApi,
      });

      expect(renderMock).not.toHaveBeenCalled();
    });
  });

  describe('3. Markdown image resolution (PNG, JPG, SVG, WebP, GIF)', () => {
    it('resolves document-relative images and URL-encoded filenames', () => {
      const root = createTempDir('img-test-');
      const docsDir = path.join(root, 'docs');
      const assetsDir = path.join(docsDir, 'assets');
      fs.mkdirSync(assetsDir, { recursive: true });

      const imgPath = path.join(assetsDir, 'arch diagram.png');
      fs.writeFileSync(imgPath, 'fake-png-data');

      const html = '<p><img src="./assets/arch%20diagram.png" alt="Architecture"></p>';
      const resolved = resolveWorkspaceImagesInHtml(
        html,
        docsDir,
        [root],
        (p) => `vscode-resource://${p}`
      );

      expect(resolved).toContain('vscode-resource://');
      expect(resolved).toContain('arch diagram.png');
      expect(resolved).not.toContain('Image unavailable');
    });

    it('resolves workspace-root-relative image paths', () => {
      const root = createTempDir('img-root-test-');
      const imagesDir = path.join(root, 'images');
      fs.mkdirSync(imagesDir, { recursive: true });

      const imgPath = path.join(imagesDir, 'schema.svg');
      fs.writeFileSync(imgPath, '<svg></svg>');

      const subDir = path.join(root, 'src', 'modules', 'auth');
      fs.mkdirSync(subDir, { recursive: true });

      // Root-relative path /images/schema.svg
      const html = '<p><img src="/images/schema.svg" alt="Schema"></p>';
      const resolved = resolveWorkspaceImagesInHtml(
        html,
        subDir,
        [root],
        (p) => `vscode-resource://${p}`
      );

      expect(resolved).toContain('vscode-resource://');
      expect(resolved).toContain('schema.svg');
    });

    it('supports all requested image extensions: jpg, jpeg, webp, gif, svg, png', () => {
      const root = createTempDir('img-formats-');
      const formats = ['photo.jpg', 'pic.jpeg', 'logo.svg', 'banner.webp', 'anim.gif', 'chart.png'];

      for (const f of formats) {
        fs.writeFileSync(path.join(root, f), 'content');
      }

      for (const f of formats) {
        const html = `<img src="./${f}" alt="${f}">`;
        const resolved = resolveWorkspaceImagesInHtml(
          html,
          root,
          [root],
          (p) => `webview://${p}`
        );
        expect(resolved).toContain(`webview://`);
        expect(resolved).not.toContain('Image unavailable');
      }
    });

    it('renders fallback badge for missing or blocked images', () => {
      const root = createTempDir('img-missing-');
      const html = '<img src="./non-existent.png" alt="Missing">';
      const resolved = resolveWorkspaceImagesInHtml(
        html,
        root,
        [root],
        (p) => `webview://${p}`
      );

      expect(resolved).toContain('class="missing-image"');
      expect(resolved).toContain('[Image unavailable: ./non-existent.png]');
    });

    it('strictly defeats directory traversal outside workspace boundary', () => {
      const root = createTempDir('img-sec-');
      const escapeHtml = '<img src="../../secret.png" alt="Escape">';
      const resolved = resolveWorkspaceImagesInHtml(
        escapeHtml,
        root,
        [root],
        (p) => `webview://${p}`
      );

      expect(resolved).toContain('class="missing-image"');
      expect(resolved).not.toContain('webview://');
    });
  });

  describe('4. Real technical specification document rendering', () => {
    it('successfully processes technical spec with multiple diagrams and tables', () => {
      const specMd = `
# Backend Architecture Spec

| Layer | Choice |
| --- | --- |
| Runtime | Node.js 22 LTS |
| DB | MongoDB 7 |

\`\`\`mermaid
flowchart TD
  API[NestJS API] --> Redis[(Redis 7)]
  API --> Mongo[(MongoDB Atlas)]
\`\`\`

\`\`\`mermaid
sequenceDiagram
  Client->>API: POST /location/batch
  API-->>Client: 202 Accepted
\`\`\`

\`\`\`plantuml
@startuml
[Mobile App] --> [API Gateway]
@enduml
\`\`\`
      `;

      const res = renderMarkdownDocument(specMd);
      expect(res.toc).toHaveLength(1);
      expect(res.toc[0]?.text).toBe('Backend Architecture Spec');
      expect(res.hasMermaid).toBe(true);
      expect(res.html).toContain('<table>');
      expect(res.html).toContain('class="mermaid-block"');
      expect(res.html).toContain('class="external-diagram-block"');
      expect(res.html).toContain('PlantUML Diagram');
    });

    it('verifies actual FamNest Backend API Spec fixture document', () => {
      const specPath = 'C:/Users/Dishant/.gemini/antigravity/brain/3e94b0e8-5c26-40a8-8524-02aae7e87ad5/.user_uploaded/media_1796045092493_896a518b.md';
      if (fs.existsSync(specPath)) {
        const content = fs.readFileSync(specPath, 'utf8');
        const res = renderMarkdownDocument(content);

        // Verify document structure and rich rendering
        expect(res.toc.length).toBeGreaterThanOrEqual(15);
        expect(res.html).toContain('FamNest Backend API Spec');
        expect(res.html).toContain('<table');
        expect(res.html).toContain('class="code-block-wrapper"');
        expect(res.html).toContain('language-json');
        expect(res.html).toContain('language-typescript');

        // Verify diagram inventory in actual FamNest file:
        // Notice: FamNest spec does not contain raw ```mermaid fences; it uses ASCII trees and tables.
        expect(res.hasMermaid).toBe(false);
      }
    });
  });
});
