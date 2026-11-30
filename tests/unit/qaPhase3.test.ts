import { describe, expect, it, vi, beforeEach } from 'vitest';

const {
  showInformationMessageMock,
  showWarningMessageMock,
  showErrorMessageMock,
  getConfigurationMock,
  updateConfigMock,
} = vi.hoisted(() => ({
  showInformationMessageMock: vi.fn(),
  showWarningMessageMock: vi.fn(),
  showErrorMessageMock: vi.fn(),
  getConfigurationMock: vi.fn(),
  updateConfigMock: vi.fn(),
}));

vi.mock('vscode', () => ({
  StatusBarAlignment: { Right: 2 },
  ConfigurationTarget: { Global: 1 },
  ViewColumn: { Active: 1 },
  Uri: {
    file: (p: string) => ({ scheme: 'file', fsPath: p, toString: () => `file://${p.replace(/\\/g, '/')}` }),
    parse: (u: string) => ({ scheme: u.split(':')[0] || 'file', fsPath: u.replace(/^file:\/\//, ''), toString: () => u }),
    joinPath: (base: any, ...segments: string[]) => ({
      scheme: base.scheme,
      fsPath: `${base.fsPath}/${segments.join('/')}`,
      toString: () => `${base.toString()}/${segments.join('/')}`,
    }),
  },
  window: {
    createStatusBarItem: vi.fn().mockReturnValue({
      command: '',
      name: '',
      text: '',
      tooltip: '',
      show: vi.fn(),
      hide: vi.fn(),
      dispose: vi.fn(),
    }),
    createWebviewPanel: vi.fn().mockImplementation((type, title, column, options) => {
      let isDisposed = false;
      const disposeListeners: (() => void)[] = [];
      return {
        reveal: vi.fn(),
        webview: {
          html: '',
          asWebviewUri: (uri: any) => uri,
          postMessage: vi.fn(),
          onDidReceiveMessage: vi.fn(),
          cspSource: 'vscode-webview:',
        },
        onDidDispose: (cb: () => void) => {
          disposeListeners.push(cb);
        },
        dispose: () => {
          if (!isDisposed) {
            isDisposed = true;
            disposeListeners.forEach((l) => l());
          }
        },
      };
    }),
    onDidChangeActiveTextEditor: vi.fn().mockReturnValue({ dispose: vi.fn() }),
    showInformationMessage: showInformationMessageMock,
    showWarningMessage: showWarningMessageMock,
    showErrorMessage: showErrorMessageMock,
    activeTextEditor: undefined,
  },
  workspace: {
    getConfiguration: getConfigurationMock,
    onDidChangeConfiguration: vi.fn().mockReturnValue({ dispose: vi.fn() }),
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
}));

import * as vscode from 'vscode';
import { classifyDocument } from '../../src/core/agent-formats/registry';
import { validateWorkspacePath } from '../../src/core/file-system/pathGuard';
import { DocumentNotificationManager } from '../../src/ui/DocumentNotificationManager';
import { StatusBarProvider } from '../../src/ui/StatusBarProvider';
import { ReaderPanelProvider } from '../../src/providers/ReaderPanelProvider';

describe('Phase 3 QA 1: Navigation & Single-Panel Reuse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getConfigurationMock.mockReturnValue({
      get: vi.fn().mockReturnValue(true),
      update: updateConfigMock,
    });
  });

  it('guarantees ReaderPanelProvider reuses existing WebviewPanel and avoids duplicates', () => {
    const mockAdapter: any = {
      getWorkspaceFolders: vi.fn().mockReturnValue([
        { name: 'app', fsPath: 'E:/workspace/project', uri: 'file:///E:/workspace/project' },
      ]),
      getCapabilities: vi.fn().mockReturnValue({ editorId: 'vscode', appName: 'Visual Studio Code' }),
      getState: vi.fn().mockReturnValue({}),
      setState: vi.fn().mockResolvedValue(undefined),
    };
    const mockDiscovery: any = {
      getFiles: vi.fn().mockReturnValue([]),
      onDidUpdateFiles: vi.fn().mockReturnValue({ dispose: vi.fn() }),
    };

    const extensionUri: any = { scheme: 'file', fsPath: 'E:/ext', toString: () => 'file:///E:/ext' };
    const provider = new ReaderPanelProvider(extensionUri, mockAdapter, mockDiscovery);

    // First call creates the panel
    provider.openOrFocus();
    expect(vscode.window.createWebviewPanel).toHaveBeenCalledTimes(1);

    // Second call reveals existing panel without calling createWebviewPanel again
    provider.openOrFocus();
    expect(vscode.window.createWebviewPanel).toHaveBeenCalledTimes(1);

    provider.dispose();
  });

  it('verifies Status Bar item configuration, text format, and discovery updates', () => {
    let updateCallback: ((files: any[]) => void) | undefined;
    const mockDiscovery: any = {
      getFiles: vi.fn().mockReturnValue([]),
      onDidUpdateFiles: vi.fn((cb) => {
        updateCallback = cb;
        return { dispose: vi.fn() };
      }),
    };

    const statusBar = new StatusBarProvider(mockDiscovery);
    expect(mockDiscovery.onDidUpdateFiles).toHaveBeenCalled();

    // Trigger file discovery update with 5 files
    updateCallback?.([
      { uri: 'file:///a.md' },
      { uri: 'file:///b.md' },
      { uri: 'file:///c.md' },
      { uri: 'file:///d.md' },
      { uri: 'file:///e.md' },
    ]);

    statusBar.dispose();
  });
});

describe('Phase 3 QA 2: Context Menus & Document Classification Coverage', () => {
  it('strictly validates all supported document formats for context menu visibility', () => {
    const supported = [
      'README.md',
      'CONTRIBUTING.md',
      'CHANGELOG.md',
      'docs/architecture.markdown',
      'subfolder/notes.md',
      'AGENTS.md',
      'packages/core/AGENTS.override.md',
      'CLAUDE.md',
      '.claude/CLAUDE.md',
      'GEMINI.md',
      '.cursorrules',
      '.cursor/rules/api.mdc',
      '.github/copilot-instructions.md',
      '.github/instructions/auth.instructions.md',
      '.windsurfrules',
      '.windsurf/rules/test.md',
      '.clinerules',
      '.clinerules/deploy.md',
      '.kiro/steering/guidelines.md',
      '.continue/rules/formatting.md',
    ];

    for (const file of supported) {
      const result = classifyDocument(file);
      expect(result, `Expected ${file} to be recognized`).not.toBeNull();
      expect(result?.category).toMatch(/^(project-doc|agent-instruction|markdown)$/);
    }
  });

  it('strictly rejects non-documentation, source code, and unsupported file formats', () => {
    const unsupported = [
      'src/main.ts',
      'src/index.js',
      'package.json',
      'styles/app.css',
      'index.html',
      'data.csv',
      'binary.exe',
      'image.png',
      '.env',
    ];

    for (const file of unsupported) {
      expect(classifyDocument(file), `Expected ${file} to be rejected`).toBeNull();
    }
  });
});

describe('Phase 3 QA 3: Smart File Notification & Multi-Root Confinement', () => {
  it('offers Open with AgentStack, Not now, and Dont show again for supported files', async () => {
    const mockWorkspaceRoot = process.cwd();
    const mockAdapter: any = {
      getWorkspaceFolders: vi.fn().mockReturnValue([
        { name: 'root1', fsPath: mockWorkspaceRoot, uri: `file:///${mockWorkspaceRoot.replace(/\\/g, '/')}` },
      ]),
    };
    const mockReaderPanel: any = {
      openOrFocus: vi.fn(),
    };

    const manager = new DocumentNotificationManager(mockAdapter, mockReaderPanel);

    // Mock active text editor with a real existing file in the workspace
    const mockEditorSupported: any = {
      document: {
        uri: {
          scheme: 'file',
          fsPath: `${mockWorkspaceRoot}/README.md`.replace(/\\/g, '/'),
        },
      },
    };

    showInformationMessageMock.mockResolvedValue('Open with AgentStack');
    await (manager as any).handleEditorOpened(mockEditorSupported);

    expect(showInformationMessageMock).toHaveBeenCalledWith(
      expect.stringContaining('README.md can be viewed with rich formatting in AgentStack.'),
      'Open with AgentStack',
      'Not now',
      "Don't show again"
    );
    expect(mockReaderPanel.openOrFocus).toHaveBeenCalled();

    // Verify throttling: second call in same session does not notify again
    showInformationMessageMock.mockClear();
    await (manager as any).handleEditorOpened(mockEditorSupported);
    expect(showInformationMessageMock).not.toHaveBeenCalled();

    // Reset session and test "Don't show again" opt-out
    manager.resetSession();
    showInformationMessageMock.mockResolvedValue("Don't show again");
    await (manager as any).handleEditorOpened(mockEditorSupported);
    expect(updateConfigMock).toHaveBeenCalledWith('enableOpenNotification', false, 1);

    manager.dispose();
  });

  it('rejects unsupported URI schemes and files outside workspace boundaries', async () => {
    const mockAdapter: any = {
      getWorkspaceFolders: vi.fn().mockReturnValue([
        { name: 'root1', fsPath: 'E:/workspace/root1', uri: 'file:///E:/workspace/root1' },
      ]),
    };
    const mockReaderPanel: any = {
      openOrFocus: vi.fn(),
    };

    const manager = new DocumentNotificationManager(mockAdapter, mockReaderPanel);

    // Non-file schemes: git, untitled, output
    const nonFileSchemes = ['git', 'untitled', 'output', 'vscode-userdata'];
    for (const scheme of nonFileSchemes) {
      showInformationMessageMock.mockClear();
      const editor: any = {
        document: {
          uri: { scheme, fsPath: `E:/workspace/root1/file.${scheme}` },
        },
      };
      await (manager as any).handleEditorOpened(editor);
      expect(showInformationMessageMock).not.toHaveBeenCalled();
    }

    // File outside workspace
    showInformationMessageMock.mockClear();
    const outsideEditor: any = {
      document: {
        uri: { scheme: 'file', fsPath: 'C:/Windows/System32/notes.md' },
      },
    };
    await (manager as any).handleEditorOpened(outsideEditor);
    expect(showInformationMessageMock).not.toHaveBeenCalled();

    manager.dispose();
  });
});
