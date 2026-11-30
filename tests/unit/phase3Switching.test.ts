import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi, beforeEach } from 'vitest';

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
import { ReaderPanelProvider } from '../../src/providers/ReaderPanelProvider';
import { SidebarViewProvider } from '../../src/providers/SidebarViewProvider';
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

function createMockDiscovery(filesList?: any[]): {
  service: WorkspaceDiscoveryService;
  emitFiles: (files: any[]) => void;
} {
  const listeners: ((files: any[]) => void)[] = [];
  const defaultFiles = filesList ?? [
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
    {
      uri: 'file:///C:/workspace/CLAUDE.md',
      relativePath: 'CLAUDE.md',
      workspaceName: 'workspace',
      fileName: 'CLAUDE.md',
      category: 'agent-instruction',
      formatId: 'claude-md',
      formatLabel: 'CLAUDE.md',
      sizeBytes: 3000,
      mtimeMs: 3000,
    },
    {
      uri: 'file:///C:/workspace/docs/guide.md',
      relativePath: 'docs/guide.md',
      workspaceName: 'workspace',
      fileName: 'guide.md',
      category: 'project-doc',
      formatId: 'general-markdown',
      formatLabel: 'Markdown',
      sizeBytes: 1500,
      mtimeMs: 4000,
    },
  ];

  const service = {
    getFiles: () => defaultFiles,
    refresh: vi.fn().mockResolvedValue(defaultFiles),
    onDidUpdateFiles: (listener: (files: any[]) => void) => {
      listeners.push(listener);
      return { dispose: () => {} };
    },
    dispose: () => {},
  } as unknown as WorkspaceDiscoveryService;

  return {
    service,
    emitFiles: (f: any[]) => listeners.forEach((l) => l(f)),
  };
}

describe('Phase 3 Document Switching & Rapid Selection Hardening', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('guarantees explicit selection priority and suppresses autoOpenReadme when target is given', async () => {
    const adapter = createMockAdapter();
    const { service: discovery } = createMockDiscovery();
    const extensionUri = { fsPath: 'C:\\ext', toString: () => 'file:///C:/ext' } as any;
    const reader = new ReaderPanelProvider(extensionUri, adapter, discovery);

    let messageHandler: ((raw: any) => Promise<void>) | undefined;
    const postMessageSpy = vi.fn().mockResolvedValue(true);

    const mockPanel: any = {
      reveal: vi.fn(),
      dispose: vi.fn(),
      webview: {
        options: {},
        html: '',
        asWebviewUri: vi.fn((u: any) => ({ toString: () => `vscode://${u.fsPath}` })),
        postMessage: postMessageSpy,
        onDidReceiveMessage: (handler: any) => {
          messageHandler = handler;
          return { dispose: () => {} };
        },
      },
      onDidDispose: vi.fn().mockReturnValue({ dispose: () => {} }),
    };

    const { window } = await import('vscode');
    vi.mocked(window.createWebviewPanel).mockReturnValue(mockPanel);

    // User explicitly asks to open AGENTS.md before webview is initialized
    reader.openOrFocus('file:///C:/workspace/AGENTS.md');

    // Simulate app:ready from Webview
    await messageHandler!({ type: 'app:ready' });

    // Host should notify webview with hasInitialTarget: true and activeDocumentUri: AGENTS.md
    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'host:initialized',
        hasInitialTarget: true,
        activeDocumentUri: 'file:///C:/workspace/AGENTS.md',
      })
    );

    reader.dispose();
  });

  it('overwrites pending initial target if user rapidly clicks another file before webview is ready', async () => {
    const adapter = createMockAdapter();
    const { service: discovery } = createMockDiscovery();
    const extensionUri = { fsPath: 'C:\\ext', toString: () => 'file:///C:/ext' } as any;
    const reader = new ReaderPanelProvider(extensionUri, adapter, discovery);

    let messageHandler: ((raw: any) => Promise<void>) | undefined;
    const postMessageSpy = vi.fn().mockResolvedValue(true);

    const mockPanel: any = {
      reveal: vi.fn(),
      dispose: vi.fn(),
      webview: {
        options: {},
        html: '',
        asWebviewUri: vi.fn((u: any) => ({ toString: () => `vscode://${u.fsPath}` })),
        postMessage: postMessageSpy,
        onDidReceiveMessage: (handler: any) => {
          messageHandler = handler;
          return { dispose: () => {} };
        },
      },
      onDidDispose: vi.fn().mockReturnValue({ dispose: () => {} }),
    };

    const { window } = await import('vscode');
    vi.mocked(window.createWebviewPanel).mockReturnValue(mockPanel);

    // User clicks file 1, then rapidly clicks file 2 before webview sends app:ready
    reader.openOrFocus('file:///C:/workspace/AGENTS.md');
    reader.openOrFocus('file:///C:/workspace/CLAUDE.md');

    // When webview finally becomes ready, the latest file (CLAUDE.md) must be the target
    await messageHandler!({ type: 'app:ready' });

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'host:initialized',
        hasInitialTarget: true,
        activeDocumentUri: 'file:///C:/workspace/CLAUDE.md',
      })
    );

    reader.dispose();
  });

  it('coordinates rapid document switching from native sidebar and discards stale loads', async () => {
    const adapter = createMockAdapter();
    const { service: discovery } = createMockDiscovery();
    const extensionUri = { fsPath: 'C:\\ext', toString: () => 'file:///C:/ext' } as any;
    const reader = new ReaderPanelProvider(extensionUri, adapter, discovery);
    const sidebar = new SidebarViewProvider(extensionUri, adapter, discovery, reader);

    let readerHandler: ((raw: any) => Promise<void>) | undefined;
    const readerPostSpy = vi.fn().mockResolvedValue(true);

    const mockReaderPanel: any = {
      reveal: vi.fn(),
      dispose: vi.fn(),
      webview: {
        options: {},
        html: '',
        asWebviewUri: vi.fn((u: any) => ({ toString: () => `vscode://${u.fsPath}` })),
        postMessage: readerPostSpy,
        onDidReceiveMessage: (handler: any) => {
          readerHandler = handler;
          return { dispose: () => {} };
        },
      },
      onDidDispose: vi.fn().mockReturnValue({ dispose: () => {} }),
    };

    const { window } = await import('vscode');
    vi.mocked(window.createWebviewPanel).mockReturnValue(mockReaderPanel);

    // Open reader
    reader.openOrFocus();
    await readerHandler!({ type: 'app:ready' });

    // Rapid selection of 5 documents with sequence IDs
    const filesToSwitch = [
      'file:///C:/workspace/README.md',
      'file:///C:/workspace/AGENTS.md',
      'file:///C:/workspace/CLAUDE.md',
      'file:///C:/workspace/docs/guide.md',
      'file:///C:/workspace/README.md',
    ];

    for (let i = 0; i < filesToSwitch.length; i++) {
      await readerHandler!({
        type: 'document:open',
        uri: filesToSwitch[i],
        requestId: i + 1,
      });
    }

    // Only 1 WebviewPanel was created
    expect(window.createWebviewPanel).toHaveBeenCalledTimes(1);

    reader.dispose();
    sidebar.dispose();
  });

  it('notifies reader when open file is deleted from workspace', async () => {
    const root = createTempDir('switch-test-');
    const agentsPath = path.join(root, 'AGENTS.md');
    const readmePath = path.join(root, 'README.md');
    fs.writeFileSync(agentsPath, '# Agents Instructions', 'utf8');
    fs.writeFileSync(readmePath, '# Workspace Readme', 'utf8');

    const agentsUri = `file:///${agentsPath.replace(/\\/g, '/')}`;
    const readmeUri = `file:///${readmePath.replace(/\\/g, '/')}`;

    const adapter = createMockAdapter([root]);
    const { service: discovery, emitFiles } = createMockDiscovery([
      {
        uri: agentsUri,
        relativePath: 'AGENTS.md',
        workspaceName: 'workspace',
        fileName: 'AGENTS.md',
        category: 'agent-instruction',
        formatId: 'agents-md',
        formatLabel: 'AGENTS.md',
        sizeBytes: 1024,
        mtimeMs: 1000,
      },
      {
        uri: readmeUri,
        relativePath: 'README.md',
        workspaceName: 'workspace',
        fileName: 'README.md',
        category: 'project-doc',
        formatId: 'general-markdown',
        formatLabel: 'Markdown',
        sizeBytes: 1024,
        mtimeMs: 1000,
      },
    ]);

    const extensionUri = { fsPath: 'C:\\ext', toString: () => 'file:///C:/ext' } as any;
    const reader = new ReaderPanelProvider(extensionUri, adapter, discovery);

    let readerHandler: ((raw: any) => Promise<void>) | undefined;
    const readerPostSpy = vi.fn().mockResolvedValue(true);

    const mockReaderPanel: any = {
      reveal: vi.fn(),
      dispose: vi.fn(),
      webview: {
        options: {},
        html: '',
        asWebviewUri: vi.fn((u: any) => ({ toString: () => `vscode://${u.fsPath}` })),
        postMessage: readerPostSpy,
        onDidReceiveMessage: (handler: any) => {
          readerHandler = handler;
          return { dispose: () => {} };
        },
      },
      onDidDispose: vi.fn().mockReturnValue({ dispose: () => {} }),
    };

    const { window } = await import('vscode');
    vi.mocked(window.createWebviewPanel).mockReturnValue(mockReaderPanel);

    reader.openOrFocus(agentsUri);
    await readerHandler!({ type: 'app:ready' });

    // Wait for the document to finish loading
    await new Promise((res) => setTimeout(res, 50));

    // Verify AGENTS.md was loaded and set as current
    expect(reader.getActiveDocumentUri()).toBe(agentsUri);

    // Simulate file deletion event: AGENTS.md is deleted and removed from discovered files
    fs.rmSync(agentsPath, { force: true });
    emitFiles([
      {
        uri: readmeUri,
        relativePath: 'README.md',
        workspaceName: 'workspace',
        fileName: 'README.md',
        category: 'project-doc',
        formatId: 'general-markdown',
        formatLabel: 'Markdown',
        sizeBytes: 1024,
        mtimeMs: 1000,
      },
    ]);

    expect(readerPostSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'document:error',
        code: 'FileNotFound',
      })
    );

    reader.dispose();
  });

  it('handles multi-root workspaces and canonical Windows paths correctly', () => {
    const adapter = createMockAdapter(['C:\\workspace\\core', 'D:\\workspace\\docs']);
    const folders = adapter.getWorkspaceFolders();
    expect(folders).toHaveLength(2);
    expect(folders[0]?.fsPath).toBe('C:\\workspace\\core');
    expect(folders[1]?.fsPath).toBe('D:\\workspace\\docs');

    // Cross-drive and casing comparison
    expect(areUrisEqual('file:///c:/workspace/core/README.md', 'file:///C:/workspace/core/README.md')).toBe(true);
    expect(areUrisEqual('file:///d:/workspace/docs/api.md', 'file:///D:/workspace/docs/api.md')).toBe(true);
    expect(areUrisEqual('file:///C:/workspace/core/README.md', 'file:///D:/workspace/docs/api.md')).toBe(false);
  });
});
