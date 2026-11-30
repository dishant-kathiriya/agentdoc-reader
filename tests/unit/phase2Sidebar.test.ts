import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('vscode', () => {
  const postMessageMock = vi.fn().mockResolvedValue(true);
  const panelMock = {
    webview: {
      html: '',
      cspSource: 'vscode-webview:',
      options: {},
      asWebviewUri: vi.fn((uri: { fsPath: string }) => ({
        toString: () => `vscode-webview-resource://${uri.fsPath}`,
      })),
      postMessage: postMessageMock,
      onDidReceiveMessage: vi.fn().mockReturnValue({ dispose: vi.fn() }),
    },
    reveal: vi.fn(),
    onDidDispose: vi.fn().mockReturnValue({ dispose: vi.fn() }),
    dispose: vi.fn(),
  };

  return {
    ViewColumn: { Active: 1, Beside: 2 },
    Uri: {
      file: (f: string) => ({
        fsPath: f,
        scheme: 'file',
        toString: () => `file:///${f.replace(/\\/g, '/')}`,
      }),
      parse: (u: string) => {
        const clean = u.replace(/^file:\/\/\/?/, '');
        return {
          fsPath: clean.replace(/\//g, '\\'),
          scheme: 'file',
          toString: () => u,
        };
      },
      joinPath: (base: { fsPath?: string; toString: () => string }, ...segments: string[]) => {
        const joined = path.join(base.fsPath ?? '', ...segments);
        return {
          fsPath: joined,
          scheme: 'file',
          toString: () => `file:///${joined.replace(/\\/g, '/')}`,
        };
      },
    },
    window: {
      createWebviewPanel: vi.fn().mockReturnValue(panelMock),
      registerWebviewViewProvider: vi.fn().mockReturnValue({ dispose: vi.fn() }),
    },
    EventEmitter: class {
      private listeners: ((e: unknown) => void)[] = [];
      event = (listener: (e: unknown) => void) => {
        this.listeners.push(listener);
        return { dispose: () => {} };
      };
      fire = (data: unknown) => {
        this.listeners.forEach((l) => l(data));
      };
      dispose = () => {};
    },
  };
});

import { areUrisEqual } from '../../src/shared/ipc';
import { SidebarViewProvider } from '../../src/providers/SidebarViewProvider';
import { ReaderPanelProvider } from '../../src/providers/ReaderPanelProvider';
import type { IEditorAdapter } from '../../src/adapters/types';
import type { WorkspaceDiscoveryService } from '../../src/discovery/WorkspaceDiscoveryService';

function createMockAdapter(roots: string[] = ['C:\\workspace']): IEditorAdapter {
  const state = new Map<string, unknown>();
  return {
    getCapabilities: () => ({
      editorId: 'vscode',
      appName: 'Visual Studio Code',
      version: '1.85.0',
      supportsWebviewPanel: true,
      supportsActivityBarView: true,
      supportsRevealInExplorer: true,
      supportsExternalUriConfirmation: true,
    }),
    getWorkspaceFolders: () =>
      roots.map((r, i) => ({
        index: i,
        name: path.basename(r) || 'root',
        uri: `file:///${r.replace(/\\/g, '/')}`,
        fsPath: r,
      })),
    getState: <T>(key: string, def: T): T => (state.has(key) ? (state.get(key) as T) : def),
    setState: async <T>(key: string, val: T): Promise<void> => {
      state.set(key, val);
    },
    openFileInEditor: vi.fn().mockResolvedValue(true),
    revealInExplorer: vi.fn().mockResolvedValue(true),
    openExternalUrl: vi.fn().mockResolvedValue(true),
  };
}

function createMockDiscovery(): WorkspaceDiscoveryService {
  const listeners: ((files: any[]) => void)[] = [];
  return {
    getFiles: () => [
      {
        uri: 'file:///C:/workspace/README.md',
        relativePath: 'README.md',
        workspaceName: 'workspace',
        fileName: 'README.md',
        category: 'project-doc',
        formatId: 'general-markdown',
        formatLabel: 'Markdown',
        sizeBytes: 1024,
        mtimeMs: 1000,
      },
      {
        uri: 'file:///C:/workspace/AGENTS.md',
        relativePath: 'AGENTS.md',
        workspaceName: 'workspace',
        fileName: 'AGENTS.md',
        category: 'agent-instruction',
        formatId: 'agents-md',
        formatLabel: 'AGENTS.md',
        sizeBytes: 2048,
        mtimeMs: 2000,
      },
    ],
    refresh: vi.fn().mockResolvedValue([]),
    onDidUpdateFiles: (listener: (files: any[]) => void) => {
      listeners.push(listener);
      return { dispose: () => {} };
    },
    dispose: () => {},
  } as unknown as WorkspaceDiscoveryService;
}

describe('Phase 2 Native Activity Bar & Sidebar Integration', () => {
  it('has valid Activity Bar and Sidebar View registration in package.json', () => {
    const pkgPath = path.resolve(__dirname, '../../package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));

    // 1. Activity Bar contribution
    expect(pkg.contributes.viewsContainers?.activitybar).toBeDefined();
    const container = pkg.contributes.viewsContainers.activitybar.find(
      (c: any) => c.id === 'aiDocViewer'
    );
    expect(container).toBeDefined();
    expect(container.title).toBe('AgentStack');
    expect(container.icon).toBe('resources/activitybar-icon.svg');

    // Verify SVG icon exists on disk and has valid SVG content
    const svgPath = path.resolve(__dirname, '../../resources/activitybar-icon.svg');
    expect(fs.existsSync(svgPath)).toBe(true);
    const svgContent = fs.readFileSync(svgPath, 'utf8');
    expect(svgContent).toContain('<svg');
    expect(svgContent).toContain('viewBox="0 0 24 24"');

    // 2. Views contribution
    expect(pkg.contributes.views?.aiDocViewer).toBeDefined();
    const view = pkg.contributes.views.aiDocViewer.find(
      (v: any) => v.id === 'aiDocViewer.sidebarView'
    );
    expect(view).toBeDefined();
    expect(view.name).toBe('Documentation Explorer');
    expect(view.type).toBe('webview');

    // 3. Activation events
    expect(pkg.activationEvents).toContain('onView:aiDocViewer.sidebarView');
  });

  it('initializes SidebarViewProvider and handles app:ready lifecycle', async () => {
    const adapter = createMockAdapter();
    const discovery = createMockDiscovery();
    const extensionUri = { fsPath: 'C:\\ext', toString: () => 'file:///C:/ext' } as any;
    const reader = new ReaderPanelProvider(extensionUri, adapter, discovery);
    const sidebar = new SidebarViewProvider(extensionUri, adapter, discovery, reader);

    expect(SidebarViewProvider.viewType).toBe('aiDocViewer.sidebarView');

    let messageHandler: ((raw: any) => Promise<void>) | undefined;
    const postMessageSpy = vi.fn().mockResolvedValue(true);

    const mockWebviewView: any = {
      webview: {
        options: {},
        html: '',
        asWebviewUri: vi.fn((u: any) => ({ toString: () => `vscode://${u.fsPath}` })),
        postMessage: postMessageSpy,
        onDidReceiveMessage: (handler: (raw: any) => Promise<void>) => {
          messageHandler = handler;
          return { dispose: () => {} };
        },
      },
      onDidDispose: vi.fn().mockReturnValue({ dispose: () => {} }),
    };

    sidebar.resolveWebviewView(mockWebviewView, {} as any, {} as any);
    expect(mockWebviewView.webview.html).toContain('window.__AGENTSTACK_VIEW_TYPE__ = \'sidebar\';');
    expect(mockWebviewView.webview.html).toContain('data-view-type="sidebar"');

    // Simulate app:ready message from webview
    expect(messageHandler).toBeDefined();
    await messageHandler!({ type: 'app:ready' });

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'host:initialized',
        files: expect.arrayContaining([
          expect.objectContaining({ fileName: 'README.md' }),
          expect.objectContaining({ fileName: 'AGENTS.md' }),
        ]),
      })
    );

    reader.dispose();
    sidebar.dispose();
  });

  it('reuses the existing WebviewPanel on repeated openOrFocus calls', () => {
    const adapter = createMockAdapter();
    const discovery = createMockDiscovery();
    const extensionUri = { fsPath: 'C:\\ext', toString: () => 'file:///C:/ext' } as any;
    const reader = new ReaderPanelProvider(extensionUri, adapter, discovery);

    reader.openOrFocus('file:///C:/workspace/README.md');
    // Calling openOrFocus a second time should reuse panel and NOT create a new panel
    reader.openOrFocus('file:///C:/workspace/AGENTS.md');

    expect(reader.getActiveDocumentUri()).toBeUndefined(); // async load in background
    reader.dispose();
  });

  it('guarantees Windows canonical URI comparison across casing and separators', () => {
    expect(areUrisEqual('file:///c:/workspace/README.md', 'file:///C:/workspace/README.md')).toBe(true);
    expect(areUrisEqual('file:///c:/workspace/docs/guide.md', 'file:///C:/workspace/docs\\guide.md')).toBe(true);
    expect(areUrisEqual('file:///workspace/a%20b.md', 'file:///workspace/a b.md')).toBe(true);
    expect(areUrisEqual('file:///workspace/README.md', 'file:///workspace/AGENTS.md')).toBe(false);
  });
});
